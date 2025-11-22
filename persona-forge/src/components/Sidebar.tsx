// Sidebar.tsx
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Plus, User, LogOut, LogIn, Menu, X, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authService } from "@/lib/auth";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = authService.isAuthenticated();
  const user = authService.getUser();

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    authService.logout();
    toast.success("Logged out successfully");
    navigate("/auth");
    setIsOpen(false);
  };

  const getUserInitials = () => {
    if (user?.name) {
      return user.name.charAt(0).toUpperCase();
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return "U";
  };

  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      {/* Top Navigation Bar with Menu Button */}
      <nav className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(!isOpen)}
                className="transition-all"
              >
                <Menu className="h-5 w-5" />
              </Button>

              <Link to="/" className="flex items-center space-x-2">
                <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-lg">P</span>
                </div>
                <span className="font-semibold text-xl text-foreground">PersonaForge</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 transition-opacity"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full w-80 bg-card border-r shadow-2xl z-50 transform transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">P</span>
              </div>
              <span className="font-semibold text-xl text-foreground">Menu</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={closeSidebar}
              className="hover:bg-accent"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto p-4">
            <div className="space-y-2">
              <Link
                to="/"
                onClick={closeSidebar}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                  isActive("/")
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "hover:bg-accent text-foreground"
                )}
              >
                <Home className="h-5 w-5" />
                <span className="font-medium">Home</span>
              </Link>

              <Link
                to="/create"
                onClick={closeSidebar}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                  isActive("/create")
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "hover:bg-accent text-foreground"
                )}
              >
                <Plus className="h-5 w-5" />
                <span className="font-medium">Create Character</span>
              </Link>

              {/* 🆕 Groups Navigation Link */}
              <Link
                to="/groups"
                onClick={closeSidebar}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                  isActive("/groups")
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "hover:bg-accent text-foreground"
                )}
              >
                <Users className="h-5 w-5" />
                <span className="font-medium">Groups</span>
              </Link>

              <Link
                to="/account"
                onClick={closeSidebar}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                  isActive("/account")
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "hover:bg-accent text-foreground"
                )}
              >
                <User className="h-5 w-5" />
                <span className="font-medium">Account</span>
              </Link>
            </div>
          </nav>

          {/* Bottom Section - Auth */}
          <div className="p-4 border-t">
            {isAuthenticated ? (
              <>
                {/* User Profile Section */}
                <div className="mb-4 pb-4 border-b">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="text-sm bg-blue-600 text-white">
                        {getUserInitials()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {user?.email?.split('@')[0] || 'User'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {user?.email}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                  onClick={handleLogout}
                >
                  <LogOut className="h-5 w-5" />
                  <span className="font-medium">Logout</span>
                </Button>
              </>
            ) : (
              <Link to="/auth" onClick={closeSidebar}>
                <Button
                  variant={isActive("/auth") ? "default" : "outline"}
                  className="w-full justify-start gap-3"
                >
                  <LogIn className="h-5 w-5" />
                  <span className="font-medium">Login</span>
                </Button>
              </Link>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;