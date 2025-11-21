// import { Link, useLocation, useNavigate } from "react-router-dom";
// import { Home, Plus, User, LogOut, LogIn } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { authService } from "@/lib/auth";
// import { toast } from "sonner";
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuLabel,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
// import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// const Navigation = () => {
//   const location = useLocation();
//   const navigate = useNavigate();
//   const isAuthenticated = authService.isAuthenticated();
//   const user = authService.getUser();

//   const isActive = (path: string) => location.pathname === path;

//   const handleLogout = () => {
//     authService.logout();
//     toast.success("Logged out successfully");
//     navigate("/auth");
//   };

//   const getUserInitials = () => {
//     if (user?.name) {
//       return user.name.charAt(0).toUpperCase();
//     }
//     if (user?.email) {
//       return user.email.charAt(0).toUpperCase();
//     }
//     return "U";
//   };

//   return (
//     <nav className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
//       <div className="container mx-auto px-4 py-4">
//         <div className="flex items-center justify-between">
//           <Link to="/" className="flex items-center space-x-2">
//             <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center">
//               <span className="text-primary-foreground font-bold text-lg">P</span>
//             </div>
//             <span className="font-semibold text-xl text-foreground">PersonaForge</span>
//           </Link>

//           <div className="flex items-center space-x-2">
//             <Button
//               variant={isActive("/") ? "default" : "ghost"}
//               size="sm"
//               asChild
//               className="transition-all"
//             >
//               <Link to="/">
//                 <Home className="h-4 w-4 mr-2" />
//                 Home
//               </Link>
//             </Button>

//             <Button
//               variant={isActive("/create") ? "default" : "ghost"}
//               size="sm"
//               asChild
//               className="transition-all"
//             >
//               <Link to="/create">
//                 <Plus className="h-4 w-4 mr-2" />
//                 Create
//               </Link>
//             </Button>

//             {/* <Button
//               variant={isActive("/account") ? "default" : "ghost"}
//               size="sm"
//               asChild
//               className="transition-all"
//             >
//               <Link to="/account">
//                 <User className="h-4 w-4 mr-2" />
//                 Account
//               </Link>
//             </Button> */}

//             <div className="ml-2 pl-2 border-l">
//               {isAuthenticated ? (
//                 <DropdownMenu>
//                   <DropdownMenuTrigger asChild>
//                     <Button variant="ghost" size="sm" className="flex items-center gap-2">
//                       <Avatar className="h-6 w-6">
//                         <AvatarFallback className="text-xs bg-gradient-primary text-primary-foreground">
//                           {getUserInitials()}
//                         </AvatarFallback>
//                       </Avatar>
//                       <span className="hidden sm:inline text-sm">
//                         {user?.email?.split('@')[0] || 'User'}
//                       </span>
//                     </Button>
//                   </DropdownMenuTrigger>
//                   <DropdownMenuContent align="end" className="w-56">
//                     <DropdownMenuLabel>
//                       <div className="flex flex-col space-y-1">
//                         <p className="text-sm font-medium">My Account</p>
//                         <p className="text-xs text-muted-foreground truncate">
//                           {user?.email}
//                         </p>
//                       </div>
//                     </DropdownMenuLabel>
//                     <DropdownMenuSeparator />
//                     <DropdownMenuItem onClick={() => navigate("/account")}>
//                       <User className="mr-2 h-4 w-4" />
//                       <span>Profile</span>
//                     </DropdownMenuItem>
//                     <DropdownMenuSeparator />
//                     <DropdownMenuItem onClick={handleLogout} className="text-red-600">
//                       <LogOut className="mr-2 h-4 w-4" />
//                       <span>Logout</span>
//                     </DropdownMenuItem>
//                   </DropdownMenuContent>
//                 </DropdownMenu>
//               ) : (
//                 <Button
//                   variant={isActive("/auth") ? "default" : "outline"}
//                   size="sm"
//                   asChild
//                   className="transition-all"
//                 >
//                   <Link to="/auth">
//                     <LogIn className="h-4 w-4 mr-2" />
//                     Login
//                   </Link>
//                 </Button>
//               )}
//             </div>
//           </div>
//         </div>
//       </div>
//     </nav>
//   );
// };

// export default Navigation;