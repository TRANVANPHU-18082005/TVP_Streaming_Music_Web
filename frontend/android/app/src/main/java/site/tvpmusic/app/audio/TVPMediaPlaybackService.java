package site.tvpmusic.app.audio;

import android.app.PendingIntent;
import android.content.Intent;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.Player;
import androidx.media3.common.Timeline;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;
import site.tvpmusic.app.MainActivity;

/**
 * Foreground MediaSessionService backed by Media3 ExoPlayer.
 * Plays HLS (.m3u8) AAC streams natively with network wake lock so audio keeps
 * playing and advancing through the queue when the screen is locked or off.
 */
public class TVPMediaPlaybackService extends MediaSessionService {

    private ExoPlayer player;
    private MediaSession mediaSession;

    private final Player.Listener serviceLifecycleListener = new Player.Listener() {
        @Override
        public void onTimelineChanged(@NonNull Timeline timeline, int reason) {
            stopIfEmptyAndStopped();
        }

        @Override
        public void onPlaybackStateChanged(int playbackState) {
            stopIfEmptyAndStopped();
        }
    };

    private void stopIfEmptyAndStopped() {
        if (player == null) return;
        if (player.getMediaItemCount() == 0 && !player.getPlayWhenReady()) {
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();

        AudioAttributes audioAttributes = new AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build();

        player = new ExoPlayer.Builder(this)
            .setMediaSourceFactory(new DefaultMediaSourceFactory(this))
            .setAudioAttributes(audioAttributes, /* handleAudioFocus= */ true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build();
        player.addListener(serviceLifecycleListener);

        Intent openAppIntent = new Intent(this, MainActivity.class);
        openAppIntent.setFlags(
            Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP
        );
        PendingIntent sessionActivity = PendingIntent.getActivity(
            this,
            0,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        mediaSession = new MediaSession.Builder(this, player)
            .setSessionActivity(sessionActivity)
            .build();
    }

    @Nullable
    @Override
    public MediaSession onGetSession(@NonNull MediaSession.ControllerInfo controllerInfo) {
        return mediaSession;
    }

    @Override
    public void onTaskRemoved(@Nullable Intent rootIntent) {
        if (player == null) {
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
            return;
        }
        if (
            !player.getPlayWhenReady() ||
            player.getMediaItemCount() == 0 ||
            player.getPlaybackState() == Player.STATE_ENDED
        ) {
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
        }
    }

    @Override
    public void onDestroy() {
        if (mediaSession != null) {
            mediaSession.release();
            mediaSession = null;
        }
        if (player != null) {
            player.removeListener(serviceLifecycleListener);
            player.release();
            player = null;
        }
        super.onDestroy();
    }
}
