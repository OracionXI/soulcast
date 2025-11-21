import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

const EditCharacter = () => {
  const navigate = useNavigate();
  const { characterId } = useParams();
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    title: "",
    description: "",
    personality: "",
    scenario: "",
    welcomeText: "",
  });

  useEffect(() => {
    loadCharacter();
  }, [characterId]);

  const loadCharacter = async () => {
    try {
      setLoading(true);
      if (!characterId) {
        toast.error("Character ID is missing");
        navigate("/");
        return;
      }

      const character = await characterApi.getById(characterId);
      
      setFormData({
        name: character.name,
        title: character.title,
        description: character.description,
        personality: character.personality,
        scenario: character.scenario,
        welcomeText: character.welcomeText,
      });
      setImagePreview(character.imageUrl || "");
      setIsPublic(character.isPublic !== undefined ? character.isPublic : true);
    } catch (error) {
      console.error("Error loading character:", error);
      toast.error("Failed to load character");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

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
    
    if (!characterId) {
      toast.error("Character ID is missing");
      return;
    }

    try {
      setSubmitting(true);
      await characterApi.update(characterId, {
        ...formData,
        imageUrl: imagePreview,
        isPublic,
      });
      
      toast.success("Character updated successfully!");
      navigate("/");
    } catch (error) {
      console.error("Error updating character:", error);
      toast.error("Failed to update character");
    } finally {
      setSubmitting(false);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-muted-foreground">Loading character...</p>
          </div>
        </main>
      </div>
    );
  }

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
              Edit Character
            </h1>
            <p className="text-muted-foreground mb-6">
              Update your character's details
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Privacy Toggle - ALREADY ADDED */}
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
                  disabled={submitting}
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
                    disabled={submitting}
                  />
                </div>

                <div>
                  <Label htmlFor="title">Title/Role</Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g., AI Assistant"
                    required
                    disabled={submitting}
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
                  placeholder="Provide a brief description of your character..."
                  className="min-h-[100px]"
                  required
                  disabled={submitting}
                />
              </div>

              <div>
                <Label htmlFor="personality">Personality Traits</Label>
                <Textarea
                  id="personality"
                  name="personality"
                  value={formData.personality}
                  onChange={handleChange}
                  placeholder="Describe the character's personality..."
                  className="min-h-[100px]"
                  required
                  disabled={submitting}
                />
              </div>

              <div>
                <Label htmlFor="scenario">Scenario/Context</Label>
                <Textarea
                  id="scenario"
                  name="scenario"
                  value={formData.scenario}
                  onChange={handleChange}
                  placeholder="Describe the scenario or context for interactions..."
                  className="min-h-[100px]"
                  required
                  disabled={submitting}
                />
              </div>

              <div>
                <Label htmlFor="welcomeText">Welcome Message</Label>
                <Textarea
                  id="welcomeText"
                  name="welcomeText"
                  value={formData.welcomeText}
                  onChange={handleChange}
                  placeholder="The first message your character will send..."
                  className="min-h-[100px]"
                  required
                  disabled={submitting}
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {submitting ? "Updating..." : "Update Character"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/")}
                  className="flex-1"
                  disabled={submitting}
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

export default EditCharacter;