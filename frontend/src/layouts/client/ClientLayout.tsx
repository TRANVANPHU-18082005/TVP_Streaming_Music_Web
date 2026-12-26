import { useSelector } from "react-redux";
import { CLIENT_PATHS } from "@/config/paths";
import { selectPlayer } from "@/features/player/slice/playerSlice";
import { Footer } from "@/layouts/client/components/Footer";
import { Header } from "@/layouts/client/components/Header";
import { MobileBottomNav } from "@/layouts/client/components/MobileBottomNav";
import { cn } from "@/lib/utils";
import { NetworkStatusBanner } from "@/components/NetworkStatusBanner";
import { Outlet, useLocation } from "react-router-dom";

const ClientLayout = () => {
  const { currentTrackId } = useSelector(selectPlayer);
  const location = useLocation();
  const isForMePage = location.pathname === `/${CLIENT_PATHS.FOR_ME}`;
  const isShortsCreatePage = location.pathname === `/${CLIENT_PATHS.SHORTS_CREATE}`;
  const isShortsPage =
    !isShortsCreatePage &&
    (location.pathname === `/${CLIENT_PATHS.SHORTS}` ||
      /^\/shorts\/[^/]+$/.test(location.pathname));
  const isMashupsPage =
    location.pathname.startsWith(`/${CLIENT_PATHS.MASHUPS_FEED}`) ||
    location.pathname === "/mashups" ||
    location.pathname === "/mashup";
  const isRoomSession = /^\/rooms\/[^/]+$/.test(location.pathname);
  const isImmersiveFeed = isForMePage || isShortsPage || isMashupsPage;
  const isHiddenHeaderPage = isImmersiveFeed || isRoomSession;

  // Responsive bottom padding: chừa chỗ an toàn cho MobileBottomNav (64px) và MiniPlayer (floating capsule)
  const responsivePadding = isHiddenHeaderPage
    ? "pb-0"
    : currentTrackId
    ? "pb-36 md:pb-28"
    : "pb-20 md:pb-0";

  return (
    <div
      className={cn(
        "relative flex flex-col bg-background font-sans antialiased text-foreground",
        isImmersiveFeed ? "h-dvh overflow-hidden overscroll-none" : "min-h-screen",
        "transition-colors duration-300",
        "transition-[padding-bottom] duration-300 ease-in-out",
        responsivePadding,
      )}
    >
      {/* Global Header */}
      {!isHiddenHeaderPage && <Header />}

      {/* Main Content Area */}
      <main className="flex-1 w-full relative z-0">
        <Outlet />
      </main>

      {!isHiddenHeaderPage && <Footer />}

      {/* Mobile Bottom Navigation Bar — chuyên biệt cho giao diện di động */}
      {!isHiddenHeaderPage && <MobileBottomNav />}

      <NetworkStatusBanner />
    </div>
  );
};

export default ClientLayout;
