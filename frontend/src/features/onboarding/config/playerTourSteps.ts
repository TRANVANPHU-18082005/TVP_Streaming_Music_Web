// src/features/onboarding/config/playerTourSteps.ts
import { TourConfig } from "../types/tour.types";

export const PLAYER_TOUR_ID = "player-mastery-tour";

// Helper to safely switch FullPlayer view tab with polling retry and settle delay.
const ensurePlayerView = (tab: "mood" | "lyrics" | "artwork" | "info"): Promise<void> => {
  return new Promise((resolve) => {
    const selector = `[data-tour="fullplayer-tab-${tab}"]`;
    const switchAndSettle = (btn: HTMLElement) => {
      if (btn.getAttribute("aria-selected") !== "true") {
        btn.click();
        window.setTimeout(resolve, 180);
      } else {
        resolve();
      }
    };

    const el = document.querySelector(selector) as HTMLElement | null;
    if (el) {
      switchAndSettle(el);
      return;
    }

    let retries = 0;
    const interval = window.setInterval(() => {
      retries++;
      const target = document.querySelector(selector) as HTMLElement | null;
      if (target) {
        window.clearInterval(interval);
        switchAndSettle(target);
      } else if (retries >= 20) {
        window.clearInterval(interval);
        resolve();
      }
    }, 40);
  });
};

export const playerTourConfig: TourConfig = {
  id: PLAYER_TOUR_ID,
  name: "Làm chủ Trình phát nhạc đỉnh cao",
  description:
    "Khám phá trọn vẹn tất cả nút chức năng: 4 Tab hiển thị, đĩa than xoay, điều khiển phát nhạc, hẹn giờ ngủ và tiện ích mở rộng.",
  iconName: "Disc3",
  category: "player",
  requiresActivePlayer: true,
  steps: [
    {
      id: "mini-track-info",
      targetSelector: '[data-tour="mini-player-track"]',
      title: "Đĩa than & Bài hát đang phát",
      description:
        "Đĩa than xoay nghệ thuật cùng tên bài hát và nghệ sĩ. Bạn có thể chạm thẳng vào đây bất kỳ lúc nào để mở trình phát toàn màn hình!",
      badge: "Bước 1/15",
      placement: "top",
      padding: 6,
    },
    {
      id: "mini-controls",
      targetSelector: '[data-tour="mini-player-controls"]',
      mobileTargetSelector: '[data-tour="mini-player-controls-mobile"]',
      title: "Cụm điều khiển nhanh trên MiniPlayer",
      description:
        "Thao tác nhanh Phát / Tạm dừng, chuyển bài trước / sau và tua nhanh thời lượng bài hát một cách tiện lợi.",
      badge: "Bước 2/15",
      placement: "top",
      padding: 6,
    },
    {
      id: "mini-expand-btn",
      targetSelector: '[data-tour="mini-player-expand"]',
      mobileTargetSelector: '[data-tour="mini-player-track"]',
      title: "Bung Trình phát Toàn màn hình",
      description:
        "Bấm vào nút phóng to này (hoặc chạm vào thanh phát nhạc trên di động) để bước vào không gian nghe nhạc FullPlayer đỉnh cao nhất!",
      badge: "Bước 3/15",
      placement: "top",
      padding: 6,
    },
    {
      id: "fullplayer-tabs",
      targetSelector: '[data-tour="fullplayer-tabs"]',
      title: "Hệ thống 4 Tab Trải nghiệm Độc bản",
      description:
        "FullPlayer chia làm 4 chế độ hiển thị chuyên sâu: Mood, Lời bài hát, Đang phát và Thông tin. Bạn có thể chạm chọn tab hoặc quẹt (swipe) ngang màn hình để chuyển đổi mượt mà.",
      badge: "Bước 4/15",
      placement: "bottom",
      padding: 8,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-tab-mood",
      targetSelector: '[data-tour="fullplayer-tab-mood"]',
      title: "Tab 1: Mood Canvas (Video Nghệ thuật)",
      description:
        "Đắm chìm vào không gian video nền nghệ thuật cảm xúc, đồng điệu với giai điệu và tâm trạng của bài hát.",
      badge: "Bước 5/15",
      placement: "bottom",
      padding: 6,
      actionBefore: () => ensurePlayerView("mood"),
    },
    {
      id: "fullplayer-tab-lyrics",
      targetSelector: '[data-tour="fullplayer-tab-lyrics"]',
      title: "Tab 2: Lời bài hát (Karaoke Sync)",
      description:
        "Lời bài hát chạy chữ đồng bộ theo thời gian thực từng mili-giây. Bạn có thể chạm vào từng câu lời để nhảy ngay đến đoạn nhạc đó và tha hồ hát theo!",
      badge: "Bước 6/15",
      placement: "bottom",
      padding: 6,
      actionBefore: () => ensurePlayerView("lyrics"),
    },
    {
      id: "fullplayer-tab-artwork",
      targetSelector: '[data-tour="fullplayer-tab-artwork"]',
      title: "Tab 3: Đang phát & Đĩa than hoài niệm",
      description:
        "Thưởng thức hình ảnh đĩa than cổ điển xoay tròn kết hợp dải sóng âm Visualizer chuyển động sống động theo từng dải tần số âm thanh.",
      badge: "Bước 7/15",
      placement: "bottom",
      padding: 6,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-tab-info",
      targetSelector: '[data-tour="fullplayer-tab-info"]',
      title: "Tab 4: Thông tin & Audio Specs",
      description:
        "Tra cứu đầy đủ thông tin ca sĩ, nhạc sĩ sáng tác, năm phát hành, định dạng âm thanh chất lượng cao AAC/HLS 320kbps.",
      badge: "Bước 8/15",
      placement: "bottom",
      padding: 6,
      actionBefore: () => ensurePlayerView("info"),
    },
    {
      id: "fullplayer-progress",
      targetSelector: '[data-tour="fullplayer-progress"]',
      title: "Thanh tua nhạc & Thời lượng",
      description:
        "Chạm hoặc kéo trượt thanh tiến trình để tua nhanh tới đoạn cao trào điệp khúc yêu thích, xem thời gian đã phát và thời lượng còn lại.",
      badge: "Bước 9/15",
      placement: "top",
      padding: 6,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-controls",
      targetSelector: '[data-tour="fullplayer-controls"]',
      title: "Bộ 5 nút điều khiển phát nhạc chính",
      description:
        "Đầy đủ chức năng: Trộn ngẫu nhiên (Shuffle), Lùi bài trước, Nút Phát/Tạm dừng trung tâm, Chuyển bài kế tiếp, và Chế độ Lặp lại (Lặp 1 bài / Lặp danh sách).",
      badge: "Bước 10/15",
      placement: "top",
      padding: 8,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-like",
      targetSelector: '[data-tour="fullplayer-like"]',
      title: "Nút Thả tim & Thêm vào Yêu thích",
      description:
        "Thả tim để lưu bài hát vào thư viện cá nhân của bạn, giúp hệ thống AI hiểu gu âm nhạc và gợi ý những bản nhạc hay hơn.",
      badge: "Bước 11/15",
      placement: "top",
      padding: 6,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-sleep-timer",
      targetSelector: '[data-tour="fullplayer-sleep-timer"]',
      title: "Hẹn giờ ngủ tự động (Sleep Timer)",
      description:
        "Đặt lịch tự động dừng nhạc sau 15, 30, 60 phút hoặc khi hết bài hiện tại — tuyệt vời khi bạn nghe nhạc thư giãn trước khi ngủ.",
      badge: "Bước 12/15",
      placement: "top",
      padding: 6,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-utilities",
      targetSelector: '[data-tour="fullplayer-utilities"]',
      title: "Thanh công cụ & Hàng đợi phát nhạc",
      description:
        "Mở danh sách hàng đợi (Queue), bật chế độ tập trung Focus Mode, bật tự động phát bài tương tự (Autoplay) và chế độ xem toàn cảnh Cinematic.",
      badge: "Bước 13/15",
      placement: "top",
      padding: 8,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-more-options",
      targetSelector: '[data-tour="fullplayer-more-options"]',
      title: "Menu tuỳ chọn mở rộng",
      description:
        "Chạm vào nút ⋯ này để thêm bài hát vào danh sách phát (Playlist), xem trang nghệ sĩ, sao chép liên kết hoặc chia sẻ bài hát với bạn bè.",
      badge: "Bước 14/15",
      placement: "bottom",
      padding: 6,
      actionBefore: () => ensurePlayerView("artwork"),
    },
    {
      id: "fullplayer-collapse",
      targetSelector: '[data-tour="fullplayer-collapse"]',
      title: "Thu nhỏ về MiniPlayer",
      description:
        "Nhấn vào mũi tên xuống (hoặc vuốt kéo màn hình từ trên xuống) để thu nhỏ FullPlayer trở lại thanh MiniPlayer mà âm nhạc vẫn phát mượt mà.",
      badge: "Bước 15/15",
      placement: "bottom",
      padding: 6,
      actionBefore: () => ensurePlayerView("artwork"),
    },
  ],
};

