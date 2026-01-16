import React, { useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Header from "./Header";
import BottomNavbar from "./BottomNavbar";
import InstallPWAButton from "./InstallPWAButton";
import PageLoader from "./PageLoader";
import { usePageTransition } from "@/hooks/use-page-transition";
import { 
  usePlatformUI, 
  useSafeArea, 
  useAndroidBackButton,
  useStatusBarTheme,
  getSafeAreaStyles 
} from "@/hooks/use-platform-ui";
import { useTheme } from "@/hooks/use-theme";
import { isAndroid } from "@/utils/platform";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const isLoading = usePageTransition();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  
  // Platform UI hooks
  const { platformClasses, safeAreaInsets } = usePlatformUI();
  useSafeArea(); // Apply safe area CSS variables
  useStatusBarTheme(theme === 'dark'); // Sync status bar with theme
  
  // Handle Android back button
  const handleBackButton = useCallback(() => {
    // Check if we can go back in history
    if (window.history.length > 1 && location.pathname !== '/') {
      navigate(-1);
      return true; // Handled
    }
    // If at root, let the system handle it (will exit app)
    return false;
  }, [navigate, location.pathname]);
  
  useAndroidBackButton(handleBackButton);
  
  // Calculate dynamic padding based on safe areas
  // Header heights: iOS has variable height due to safe area, Android is fixed
  const headerHeight = isAndroid() ? 70 : 70 + safeAreaInsets.top;
  const bottomNavHeight = isAndroid() ? 80 : 80 + safeAreaInsets.bottom;
  
  const mainPaddingTop = `${headerHeight}px`;
  const mainPaddingBottom = `${bottomNavHeight}px`;
  
  return (
    <div 
      className={`flex flex-col min-h-screen ${platformClasses.join(' ')}`}
      style={getSafeAreaStyles({ top: false, bottom: false })} // Apply safe area to container
    >
      {isLoading && <PageLoader />}
      <Header />
      <main 
        className="flex-grow px-4 md:px-6 py-8 pb-20 lg:pb-8 max-w-screen-2xl mx-auto w-full"
        style={{
          paddingTop: mainPaddingTop,
          paddingBottom: mainPaddingBottom,
        }}
      >
        {children}
      </main>
      <InstallPWAButton />
      <footer className="border-t mt-12 hidden lg:block">
        {/* Rodapé vazio ou para conteúdo futuro */}
      </footer>
      <BottomNavbar />
    </div>
  );
};

export default Layout;