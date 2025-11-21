import { useState } from "react";
import { useNavigate } from "react-router-dom";
// import Navigation from "@/components/Navigation";
import Sidebar from "@/components/Sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Upload, ArrowLeft, Lock, Globe } from "lucide-react";
import { toast } from "sonner";
import { characterApi } from "@/lib/api";
import { Switch } from "@/components/ui/switch";

const CreateCharacter = () => {
  const navigate = useNavigate();
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    title: "",
    description: "",
    personality: "",
    scenario: "",
    welcomeText: "",
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      await characterApi.create({
        ...formData,
        imageUrl: imagePreview || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop",
        isPublic,
      });
      toast.success("Character created successfully!");
      navigate("/");
    } catch (error) {
      console.error('Error creating character:', error);
      toast.error("Failed to create character");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>

          <Card className="p-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Create New Character
            </h1>
            <p className="text-muted-foreground mb-6">
              Bring your character to life with detailed information
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Privacy Toggle */}
              <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  {isPublic ? (
                    <Globe className="h-5 w-5 text-primary" />
                  ) : (
                    <Lock className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label className="text-base font-semibold">
                      {isPublic ? "Public Character" : "Private Character"}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {isPublic 
                        ? "Everyone can see and chat with this character"
                        : "Only you can see and chat with this character"
                      }
                    </p>
                  </div>
                </div>
                <Switch
                  checked={isPublic}
                  onCheckedChange={setIsPublic}
                />
              </div>

              <div>
                <Label htmlFor="image">Character Image</Label>
                <div className="mt-2">
                  <label
                    htmlFor="image-upload"
                    className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <div className="flex flex-col items-center">
                        <Upload className="h-12 w-12 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">
                          Click to upload character image
                        </p>
                      </div>
                    )}
                    <input
                      id="image-upload"
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Character Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g., Aria"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g., Creative Writer"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="A brief description of your character..."
                  rows={3}
                  required
                />
              </div>

              <div>
                <Label htmlFor="personality">Personality</Label>
                <Textarea
                  id="personality"
                  name="personality"
                  value={formData.personality}
                  onChange={handleChange}
                  placeholder="Describe their personality traits..."
                  rows={3}
                  required
                />
              </div>

              <div>
                <Label htmlFor="scenario">Scenario</Label>
                <Textarea
                  id="scenario"
                  name="scenario"
                  value={formData.scenario}
                  onChange={handleChange}
                  placeholder="Where and how do you meet this character?"
                  rows={3}
                  required
                />
              </div>

              <div>
                <Label htmlFor="welcomeText">Welcome Message</Label>
                <Textarea
                  id="welcomeText"
                  name="welcomeText"
                  value={formData.welcomeText}
                  onChange={handleChange}
                  placeholder="Their first message to you..."
                  rows={2}
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Creating..." : "Create Character"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default CreateCharacter;