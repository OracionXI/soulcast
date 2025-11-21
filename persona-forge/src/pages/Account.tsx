import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, User, Edit2, Save, X, Trash2 } from "lucide-react";
import { personalityApi } from "@/lib/api";
import { authService } from "@/lib/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const Account = () => {
  const [personalities, setPersonalities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPersonality, setNewPersonality] = useState({
    name: "",
    description: "",
  });
  
  // Edit personality state
  const [editingPersonality, setEditingPersonality] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  // Delete confirmation state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [personalityToDelete, setPersonalityToDelete] = useState<any>(null);
  
  // Profile state
  const [user, setUser] = useState(authService.getUser());
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(user?.name || "");
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    fetchPersonalities();
  }, []);

  const fetchPersonalities = async () => {
    try {
      setLoading(true);
      const userId = user?.id;
      // Only fetch personalities for the current user
      const data = await personalityApi.getAll(userId);
      setPersonalities(data);
    } catch (error) {
      console.error('Error fetching personalities:', error);
      toast.error('Failed to load personalities');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePersonality = async () => {
    if (!newPersonality.name || !newPersonality.description) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      const userId = user?.id || 'default-user-id';
      await personalityApi.create({
        ...newPersonality,
        userId,
      });
      setNewPersonality({ name: "", description: "" });
      toast.success("Personality created!");
      fetchPersonalities();
    } catch (error) {
      console.error('Error creating personality:', error);
      toast.error("Failed to create personality");
    }
  };

  const handleEditPersonality = (personality: any) => {
    setEditingPersonality({ ...personality });
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingPersonality.name || !editingPersonality.description) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await personalityApi.update(editingPersonality.id, {
        name: editingPersonality.name,
        description: editingPersonality.description,
      });
      toast.success("Personality updated!");
      setEditDialogOpen(false);
      setEditingPersonality(null);
      fetchPersonalities();
    } catch (error) {
      console.error('Error updating personality:', error);
      toast.error("Failed to update personality");
    }
  };

  const handleDeleteClick = (personality: any) => {
    setPersonalityToDelete(personality);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!personalityToDelete) return;

    try {
      await personalityApi.delete(personalityToDelete.id);
      toast.success("Personality deleted!");
      setDeleteConfirmOpen(false);
      setPersonalityToDelete(null);
      fetchPersonalities();
    } catch (error) {
      console.error('Error deleting personality:', error);
      toast.error("Failed to delete personality");
    }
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

  const handleSaveName = async () => {
    try {
      setProfileLoading(true);
      
      // Call API to update profile
      const response = await fetch('http://192.168.10.200:5000/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authService.getToken()}`,
        },
        body: JSON.stringify({ name: tempName }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update profile');
      }

      const updatedUser = await response.json();
      
      // Update local storage and state
      authService.setUser(updatedUser);
      setUser(updatedUser);
      setIsEditingName(false);
      
      toast.success("Profile updated successfully!");
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.message || "Failed to update profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setTempName(user?.name || "");
    setIsEditingName(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          
          {/* Profile Section */}
          <Card className="mb-8 p-6 bg-gradient-card">
            <h2 className="text-2xl font-bold text-foreground mb-6">Profile Information</h2>
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="profile-name">Name</Label>
                <div className="flex gap-2">
                  {isEditingName ? (
                    <>
                      <Input
                        id="profile-name"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        placeholder="Enter your name"
                        className="flex-1"
                        disabled={profileLoading}
                      />
                      <Button onClick={handleSaveName} size="icon" disabled={profileLoading}>
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button onClick={handleCancelEdit} size="icon" variant="outline" disabled={profileLoading}>
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Input
                        id="profile-name"
                        value={user?.name || "Not set"}
                        disabled
                        className="flex-1"
                      />
                      <Button onClick={() => setIsEditingName(true)} size="icon" variant="outline">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-email">Email</Label>
                <Input
                  id="profile-email"
                  value={user?.email}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
              </div>
            </div>
          </Card>

          {/* Personalities Section */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-3xl font-bold text-foreground">
                  My Personalities
                </h2>
                <p className="text-muted-foreground mt-1">
                  Manage your different conversation personas
                </p>
              </div>

              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Personality
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Personality</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="personality-name">Name</Label>
                      <Input
                        id="personality-name"
                        value={newPersonality.name}
                        onChange={(e) =>
                          setNewPersonality({
                            ...newPersonality,
                            name: e.target.value,
                          })
                        }
                        placeholder="e.g., Professional Me"
                      />
                    </div>
                    <div>
                      <Label htmlFor="personality-description">Description</Label>
                      <Textarea
                        id="personality-description"
                        value={newPersonality.description}
                        onChange={(e) =>
                          setNewPersonality({
                            ...newPersonality,
                            description: e.target.value,
                          })
                        }
                        placeholder="Describe this personality..."
                        rows={3}
                      />
                    </div>
                    <Button onClick={handleCreatePersonality} className="w-full">
                      Create
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">Loading personalities...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {personalities.map((personality: any) => (
                    <Card
                      key={personality.id}
                      className="p-6 hover:shadow-lg transition-all duration-300 bg-gradient-card"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="h-12 w-12 rounded-full bg-gradient-primary flex items-center justify-center">
                          <span className="text-primary-foreground font-semibold text-lg">
                            {personality.name.charAt(0)}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditPersonality(personality)}
                            className="h-8 w-8"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteClick(personality)}
                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <h3 className="font-semibold text-lg mb-2">{personality.name}</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {personality.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Created {new Date(personality.createdAt).toLocaleDateString()}
                      </p>
                    </Card>
                  ))}
                </div>

                {personalities.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground text-lg mb-4">
                      No personalities created yet
                    </p>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Create Your First Personality
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create New Personality</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div>
                            <Label htmlFor="personality-name-empty">Name</Label>
                            <Input
                              id="personality-name-empty"
                              value={newPersonality.name}
                              onChange={(e) =>
                                setNewPersonality({
                                  ...newPersonality,
                                  name: e.target.value,
                                })
                              }
                              placeholder="e.g., Professional Me"
                            />
                          </div>
                          <div>
                            <Label htmlFor="personality-description-empty">
                              Description
                            </Label>
                            <Textarea
                              id="personality-description-empty"
                              value={newPersonality.description}
                              onChange={(e) =>
                                setNewPersonality({
                                  ...newPersonality,
                                  description: e.target.value,
                                })
                              }
                              placeholder="Describe this personality..."
                              rows={3}
                            />
                          </div>
                          <Button onClick={handleCreatePersonality} className="w-full">
                            Create
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Edit Personality Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Personality</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="edit-personality-name">Name</Label>
              <Input
                id="edit-personality-name"
                value={editingPersonality?.name || ""}
                onChange={(e) =>
                  setEditingPersonality({
                    ...editingPersonality,
                    name: e.target.value,
                  })
                }
                placeholder="e.g., Professional Me"
              />
            </div>
            <div>
              <Label htmlFor="edit-personality-description">Description</Label>
              <Textarea
                id="edit-personality-description"
                value={editingPersonality?.description || ""}
                onChange={(e) =>
                  setEditingPersonality({
                    ...editingPersonality,
                    description: e.target.value,
                  })
                }
                placeholder="Describe this personality..."
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSaveEdit} className="flex-1">
                Save Changes
              </Button>
              <Button 
                onClick={() => {
                  setEditDialogOpen(false);
                  setEditingPersonality(null);
                }} 
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Personality?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{personalityToDelete?.name}"? This action cannot be undone.
              All conversations using this personality will no longer reference it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPersonalityToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Account;