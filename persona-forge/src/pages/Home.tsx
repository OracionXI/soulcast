import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import CharacterCard from "@/components/CharacterCard";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { characterApi } from "@/lib/api";
import { toast } from "sonner";

const Home = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCharacters();
  }, []);

  const fetchCharacters = async () => {
    try {
      setLoading(true);
      const data = await characterApi.getAll();
      setCharacters(data);
    } catch (error) {
      console.error('Error fetching characters:', error);
      toast.error('Failed to load characters');
    } finally {
      setLoading(false);
    }
  };

  const filteredCharacters = characters.filter(
    (character: any) =>
      character.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      character.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      character.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Discover Characters
            </h1>
            <p className="text-muted-foreground text-lg mb-6">
              Chat with unique personalities and explore endless conversations
            </p>

            <div className="relative max-w-md mx-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search characters..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg">Loading characters...</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCharacters.map((character: any) => (
                  <CharacterCard 
                    key={character.id} 
                    character={character}
                    onDelete={fetchCharacters}
                  />
                ))}
              </div>

              {filteredCharacters.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground text-lg">No characters found</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Home;