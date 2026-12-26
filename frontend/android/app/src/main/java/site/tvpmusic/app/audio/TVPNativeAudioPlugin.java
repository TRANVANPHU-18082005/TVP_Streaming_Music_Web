package site.tvpmusic.app.audio;

import android.content.ComponentName;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.session.MediaController;
import androidx.media3.session.SessionToken;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.common.util.concurrent.ListenableFuture;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;
import java.util.concurrent.ExecutionException;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Capacitor bridge exposing Media3 ExoPlayer running inside TVPMediaPlaybackService.
 */
@CapacitorPlugin(name = "TVPNativeAudio")
public class TVPNativeAudioPlugin extends Plugin {

    private static final long TICK_INTERVAL_MS = 250L;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Queue<Runnable> pendingActions = new ArrayDeque<>();

    private @Nullable ListenableFuture<MediaController> controllerFuture;
    private @Nullable MediaController controller;
    private boolean isTicking = false;

    // Deduplication & echo-prevention state
    private @Nullable String lastEmittedTrackId = null;
    private @Nullable Boolean lastEmittedPlaying = null;
    private @Nullable Boolean lastEmittedBuffering = null;
    private int lastEmittedPlaybackState = -1;

    private final Runnable timeTickRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isTicking || controller == null) return;
            emitTimeUpdate(controller);
            if (controller.isPlaying() || shouldKeepTicking()) {
                mainHandler.postDelayed(this, TICK_INTERVAL_MS);
            } else {
                isTicking = false;
            }
        }
    };

    private boolean shouldKeepTicking() {
        if (controller == null) return false;
        int state = controller.getPlaybackState();
        return (
            controller.getMediaItemCount() > 0 &&
            controller.getPlayWhenReady() &&
            state != Player.STATE_IDLE &&
            state != Player.STATE_ENDED
        );
    }

    private final Player.Listener playerListener = new Player.Listener() {
        @Override
        public void onMediaItemTransition(@Nullable MediaItem mediaItem, int reason) {
            if (controller == null) return;
            String newTrackId = mediaItem != null ? mediaItem.mediaId : null;
            if (newTrackId == null || newTrackId.equals(lastEmittedTrackId)) {
                return;
            }
            lastEmittedTrackId = newTrackId;
            JSObject payload = new JSObject();
            payload.put("index", controller.getCurrentMediaItemIndex());
            payload.put("trackId", newTrackId);
            notifyListeners("trackChanged", payload);
            emitTimeUpdate(controller);
        }

        @Override
        public void onPlayWhenReadyChanged(boolean playWhenReady, int reason) {
            emitStateChanged();
            if (shouldKeepTicking()) {
                startTicker();
            } else {
                stopTicker();
                if (controller != null) emitTimeUpdate(controller);
            }
        }

        @Override
        public void onIsPlayingChanged(boolean isPlaying) {
            emitStateChanged();
            if (isPlaying || shouldKeepTicking()) {
                startTicker();
            } else {
                stopTicker();
                if (controller != null) emitTimeUpdate(controller);
            }
        }

        @Override
        public void onPlaybackStateChanged(int playbackState) {
            emitStateChanged();
            if (playbackState == Player.STATE_ENDED && controller != null) {
                stopTicker();
                MediaItem item = controller.getCurrentMediaItem();
                JSObject payload = new JSObject();
                payload.put("lastTrackId", item != null ? item.mediaId : JSONObject.NULL);
                notifyListeners("queueEnded", payload);
            }
        }

        @Override
        public void onPlayerError(@NonNull PlaybackException error) {
            JSObject payload = new JSObject();
            payload.put(
                "message",
                error.getMessage() != null ? error.getMessage() : "Playback error"
            );
            MediaItem item = controller != null ? controller.getCurrentMediaItem() : null;
            payload.put("trackId", item != null ? item.mediaId : JSONObject.NULL);
            notifyListeners("error", payload);
        }
    };

    @Override
    public void load() {
        super.load();
        ensureController();
    }

    private void ensureController() {
        if (controller != null || controllerFuture != null) return;
        mainHandler.post(() -> {
            if (getContext() == null || controller != null || controllerFuture != null) return;
            SessionToken token = new SessionToken(
                getContext(),
                new ComponentName(getContext(), TVPMediaPlaybackService.class)
            );
            controllerFuture = new MediaController.Builder(getContext(), token).buildAsync();
            controllerFuture.addListener(
                () -> {
                    try {
                        controller = controllerFuture.get();
                        controller.addListener(playerListener);
                        flushPendingActions();
                        emitStateChanged();
                    } catch (ExecutionException | InterruptedException ignored) {
                        controllerFuture = null;
                    }
                },
                ContextCompat.getMainExecutor(getContext())
            );
        });
    }

    private void withController(Runnable action) {
        mainHandler.post(() -> {
            if (controller != null) {
                action.run();
            } else {
                pendingActions.add(action);
                ensureController();
            }
        });
    }

    private void flushPendingActions() {
        while (controller != null && !pendingActions.isEmpty()) {
            Runnable task = pendingActions.poll();
            if (task != null) task.run();
        }
    }

    private void startTicker() {
        if (isTicking) return;
        isTicking = true;
        mainHandler.post(timeTickRunnable);
    }

    private void stopTicker() {
        isTicking = false;
        mainHandler.removeCallbacks(timeTickRunnable);
    }

    private void emitStateChanged() {
        if (controller == null) return;
        int state = controller.getPlaybackState();
        boolean hasMedia = controller.getMediaItemCount() > 0;
        boolean playWhenReady = controller.getPlayWhenReady();
        // Keep logical playing intent true while buffering so UI never flickers play/pause
        boolean effectivePlaying =
            hasMedia &&
            playWhenReady &&
            state != Player.STATE_IDLE &&
            state != Player.STATE_ENDED;
        boolean isBuffering = hasMedia && state == Player.STATE_BUFFERING;

        if (
            lastEmittedPlaying != null &&
            lastEmittedPlaying == effectivePlaying &&
            lastEmittedBuffering != null &&
            lastEmittedBuffering == isBuffering &&
            lastEmittedPlaybackState == state
        ) {
            return;
        }

        lastEmittedPlaying = effectivePlaying;
        lastEmittedBuffering = isBuffering;
        lastEmittedPlaybackState = state;

        JSObject payload = new JSObject();
        payload.put("isPlaying", effectivePlaying);
        payload.put("playWhenReady", playWhenReady);
        payload.put("isBuffering", isBuffering);
        payload.put("playbackState", state);
        notifyListeners("stateChanged", payload);
    }

    private void emitTimeUpdate(@NonNull MediaController player) {
        long posMs = Math.max(0L, player.getCurrentPosition());
        long durMs = player.getDuration();
        double durSec = durMs == C.TIME_UNSET || durMs < 0L ? 0.0 : durMs / 1000.0;
        MediaItem item = player.getCurrentMediaItem();

        JSObject payload = new JSObject();
        payload.put("position", posMs / 1000.0);
        payload.put("duration", durSec);
        payload.put("trackId", item != null ? item.mediaId : JSONObject.NULL);
        notifyListeners("timeUpdate", payload);
    }

    private @Nullable MediaItem toMediaItem(@NonNull JSONObject obj) {
        String id = obj.optString("id", "").trim();
        String url = obj.optString("url", "").trim();
        if (id.isEmpty() || url.isEmpty()) return null;

        String title = obj.optString("title", "TVP Music");
        String artist = obj.optString("artist", "");
        String album = obj.optString("album", "TVP Music Single");
        String artwork = obj.optString("artwork", "").trim();

        MediaMetadata.Builder metadataBuilder = new MediaMetadata.Builder()
            .setTitle(title)
            .setArtist(artist)
            .setAlbumTitle(album);
        if (!artwork.isEmpty()) {
            metadataBuilder.setArtworkUri(Uri.parse(artwork));
        }

        return new MediaItem.Builder()
            .setMediaId(id)
            .setUri(Uri.parse(url))
            .setMediaMetadata(metadataBuilder.build())
            .build();
    }

    private List<MediaItem> parseMediaItems(@Nullable JSArray array) {
        List<MediaItem> items = new ArrayList<>();
        if (array == null) return items;
        for (int i = 0; i < array.length(); i++) {
            try {
                JSONObject obj = array.getJSONObject(i);
                MediaItem item = toMediaItem(obj);
                if (item != null) items.add(item);
            } catch (JSONException ignored) {
                // skip malformed entry
            }
        }
        return items;
    }

    @PluginMethod
    public void setQueue(PluginCall call) {
        List<MediaItem> items = parseMediaItems(call.getArray("items"));
        int startIndex = Math.max(0, call.getInt("startIndex", 0));
        double startPosSec = call.getDouble("startPosition", 0.0);
        boolean autoPlay = Boolean.TRUE.equals(call.getBoolean("autoPlay", false));

        if (items.isEmpty()) {
            call.reject("Queue is empty");
            return;
        }
        int safeIndex = Math.min(startIndex, items.size() - 1);
        long startPosMs = (long) Math.max(0.0, startPosSec * 1000.0);

        withController(() -> {
            lastEmittedTrackId = items.get(safeIndex).mediaId;
            lastEmittedPlaying = null;
            controller.setMediaItems(items, safeIndex, startPosMs);
            controller.prepare();
            controller.setPlayWhenReady(autoPlay);
            if (autoPlay) startTicker();
            call.resolve();
        });
    }

    @PluginMethod
    public void appendQueue(PluginCall call) {
        List<MediaItem> items = parseMediaItems(call.getArray("items"));
        withController(() -> {
            if (!items.isEmpty()) {
                controller.addMediaItems(items);
            }
            call.resolve();
        });
    }

    /**
     * Reconciles the native ExoPlayer timeline with the JS queue WITHOUT reloading
     * or interrupting the currently playing item (used for shuffle, reorder, remove,
     * play-next, and background metadata hydration).
     */
    @PluginMethod
    public void syncQueue(PluginCall call) {
        List<MediaItem> items = parseMediaItems(call.getArray("items"));
        int targetIndex = call.getInt("currentIndex", 0);

        withController(() -> {
            if (items.isEmpty()) {
                call.resolve();
                return;
            }
            int safeIndex = Math.max(0, Math.min(targetIndex, items.size() - 1));
            String targetId = items.get(safeIndex).mediaId;
            MediaItem current = controller.getCurrentMediaItem();
            int oldIndex = controller.getCurrentMediaItemIndex();
            int count = controller.getMediaItemCount();

            if (
                current != null &&
                oldIndex >= 0 &&
                oldIndex < count &&
                current.mediaId.equals(targetId)
            ) {
                lastEmittedTrackId = current.mediaId;
                if (oldIndex + 1 < count) {
                    controller.removeMediaItems(oldIndex + 1, count);
                }
                if (oldIndex > 0) {
                    controller.removeMediaItems(0, oldIndex);
                }
                if (safeIndex > 0) {
                    controller.addMediaItems(0, items.subList(0, safeIndex));
                }
                if (safeIndex + 1 < items.size()) {
                    controller.addMediaItems(items.subList(safeIndex + 1, items.size()));
                }
            } else {
                long keepPos = Math.max(0L, controller.getCurrentPosition());
                lastEmittedTrackId = targetId;
                lastEmittedPlaying = null;
                controller.setMediaItems(items, safeIndex, keepPos);
                controller.prepare();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void play(PluginCall call) {
        withController(() -> {
            controller.play();
            startTicker();
            call.resolve();
        });
    }

    @PluginMethod
    public void pause(PluginCall call) {
        withController(() -> {
            controller.pause();
            stopTicker();
            call.resolve();
        });
    }

    @PluginMethod
    public void seekTo(PluginCall call) {
        double posSec = call.getDouble("position", 0.0);
        long posMs = (long) Math.max(0.0, posSec * 1000.0);
        withController(() -> {
            controller.seekTo(posMs);
            emitTimeUpdate(controller);
            call.resolve();
        });
    }

    @PluginMethod
    public void skipToIndex(PluginCall call) {
        int index = call.getInt("index", 0);
        boolean autoPlay = Boolean.TRUE.equals(call.getBoolean("autoPlay", true));
        withController(() -> {
            if (index >= 0 && index < controller.getMediaItemCount()) {
                lastEmittedTrackId = controller.getMediaItemAt(index).mediaId;
                lastEmittedPlaying = null;
                controller.seekToDefaultPosition(index);
                controller.setPlayWhenReady(autoPlay);
                if (autoPlay) startTicker();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void next(PluginCall call) {
        withController(() -> {
            if (controller.hasNextMediaItem()) {
                controller.seekToNextMediaItem();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void previous(PluginCall call) {
        withController(() -> {
            if (controller.hasPreviousMediaItem()) {
                controller.seekToPreviousMediaItem();
            } else {
                controller.seekTo(0L);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        double volume = call.getDouble("volume", 1.0);
        float clamped = (float) Math.max(0.0, Math.min(1.0, volume));
        withController(() -> {
            controller.setVolume(clamped);
            call.resolve();
        });
    }

    @PluginMethod
    public void setRepeatMode(PluginCall call) {
        String mode = call.getString("mode", "off");
        int repeatMode;
        if ("one".equals(mode)) {
            repeatMode = Player.REPEAT_MODE_ONE;
        } else if ("all".equals(mode)) {
            repeatMode = Player.REPEAT_MODE_ALL;
        } else {
            repeatMode = Player.REPEAT_MODE_OFF;
        }
        withController(() -> {
            controller.setRepeatMode(repeatMode);
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        withController(() -> {
            stopTicker();
            lastEmittedTrackId = null;
            lastEmittedPlaying = null;
            lastEmittedBuffering = null;
            lastEmittedPlaybackState = -1;
            controller.setPlayWhenReady(false);
            controller.stop();
            controller.clearMediaItems();
            call.resolve();
        });
    }

    @PluginMethod
    public void getState(PluginCall call) {
        withController(() -> {
            long posMs = Math.max(0L, controller.getCurrentPosition());
            long durMs = controller.getDuration();
            double durSec = durMs == C.TIME_UNSET || durMs < 0L ? 0.0 : durMs / 1000.0;
            MediaItem item = controller.getCurrentMediaItem();
            int playbackState = controller.getPlaybackState();
            boolean hasMedia = controller.getMediaItemCount() > 0;
            boolean playWhenReady = controller.getPlayWhenReady();
            boolean effectivePlaying =
                hasMedia &&
                playWhenReady &&
                playbackState != Player.STATE_IDLE &&
                playbackState != Player.STATE_ENDED;
            boolean isBuffering = hasMedia && playbackState == Player.STATE_BUFFERING;

            JSObject state = new JSObject();
            state.put("trackId", item != null ? item.mediaId : JSONObject.NULL);
            state.put("index", controller.getCurrentMediaItemIndex());
            state.put("isPlaying", effectivePlaying);
            state.put("isBuffering", isBuffering);
            state.put("position", posMs / 1000.0);
            state.put("duration", durSec);
            call.resolve(state);
        });
    }

    @Override
    protected void handleOnDestroy() {
        stopTicker();
        if (controller != null) {
            controller.removeListener(playerListener);
            controller = null;
        }
        if (controllerFuture != null) {
            MediaController.releaseFuture(controllerFuture);
            controllerFuture = null;
        }
        super.handleOnDestroy();
    }
}
