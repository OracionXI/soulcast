import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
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
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select";
  import { Label } from "@/components/ui/label";
  import { Input } from "@/components/ui/input";
  import { Textarea } from "@/components/ui/textarea";
  import { Button } from "@/components/ui/button";
  
  interface ChatSettingsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    personalities: any[];
    selectedPersona: string;
    editedCharacter: any;
    models: any[];
    selectedModel: string;
    onPersonaChange: (value: string) => void;
    onCharacterChange: (character: any) => void;
    onSaveCharacter: () => void;
    onBackgroundChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onResetChat: () => void;
    onModelChange: (value: string) => void;
  }
  
  const ChatSettingsDialog = ({
    open,
    onOpenChange,
    personalities,
    selectedPersona,
    editedCharacter,
    models,
    selectedModel,
    onPersonaChange,
    onCharacterChange,
    onSaveCharacter,
    onBackgroundChange,
    onResetChat,
    onModelChange,
  }: ChatSettingsDialogProps) => {
    const [showPersonaConfirm, setShowPersonaConfirm] = useState(false);
    const [pendingPersonaId, setPendingPersonaId] = useState<string>("");
    const [showModelConfirm, setShowModelConfirm] = useState(false);
    const [pendingModelId, setPendingModelId] = useState<string>("");

    const handlePersonaSelectChange = (value: string) => {
      if (value !== selectedPersona) {
        setPendingPersonaId(value);
        setShowPersonaConfirm(true);
      }
    };

    // 🔧 FIX: Change persona FIRST, then reset
    const handleConfirmPersonaChange = async () => {
      onPersonaChange(pendingPersonaId);
      setShowPersonaConfirm(false);
      setPendingPersonaId("");
      
      // Small delay to ensure state updates
      await new Promise(resolve => setTimeout(resolve, 100));
      await onResetChat();
    };

    const handleCancelPersonaChange = () => {
      setShowPersonaConfirm(false);
      setPendingPersonaId("");
    };

    const handleModelSelectChange = (value: string) => {
      if (value !== selectedModel) {
        setPendingModelId(value);
        setShowModelConfirm(true);
      }
    };

    // 🔧 FIX: Change model FIRST, then reset
    const handleConfirmModelChange = async () => {
      await onModelChange(pendingModelId);
      setShowModelConfirm(false);
      setPendingModelId("");
      
      // Small delay to ensure state updates
      await new Promise(resolve => setTimeout(resolve, 100));
      await onResetChat();
    };

    const handleCancelModelChange = () => {
      setShowModelConfirm(false);
      setPendingModelId("");
    };

    return (
      <>
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Settings</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              {/* Model Selection */}
              <div>
                <h3 className="font-semibold mb-4">Select AI Model</h3>
                <Select value={selectedModel} onValueChange={handleModelSelectChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose AI model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map((model: any) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedModel && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {models.find((m: any) => m.id === selectedModel)?.description}
                  </p>
                )}
              </div>

              {/* Persona Selection */}
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Select Persona</h3>
                <Select value={selectedPersona} onValueChange={handlePersonaSelectChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose your persona" />
                  </SelectTrigger>
                  <SelectContent>
                    {personalities.map((persona: any) => (
                      <SelectItem key={persona.id} value={persona.id}>
                        {persona.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedPersona && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {personalities.find((p: any) => p.id === selectedPersona)?.description}
                  </p>
                )}
              </div>
    
              {/* Edit Character */}
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Edit Character</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="edit-name">Name</Label>
                    <Input
                      id="edit-name"
                      value={editedCharacter?.name || ""}
                      onChange={(e) =>
                        onCharacterChange({
                          ...editedCharacter,
                          name: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-personality">Personality</Label>
                    <Textarea
                      id="edit-personality"
                      value={editedCharacter?.personality || ""}
                      onChange={(e) =>
                        onCharacterChange({
                          ...editedCharacter,
                          personality: e.target.value,
                        })
                      }
                      rows={3}
                    />
                  </div>
                  <Button onClick={onSaveCharacter} className="w-full">
                    Save Changes
                  </Button>
                </div>
              </div>
    
              {/* Change Background */}
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Change Background</h3>
                <Label htmlFor="background-upload" className="cursor-pointer block">
                  <div className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/50 transition-colors">
                    <p className="text-sm text-muted-foreground">
                      Click to upload background image
                    </p>
                  </div>
                  <input
                    id="background-upload"
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={onBackgroundChange}
                  />
                </Label>
              </div>
    
              {/* Reset Chat */}
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Reset Chat</h3>
                <Button
                  onClick={onResetChat}
                  variant="destructive"
                  className="w-full"
                >
                  Reset Chat History
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Persona Change Confirmation Dialog */}
        <AlertDialog open={showPersonaConfirm} onOpenChange={setShowPersonaConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Change Persona?</AlertDialogTitle>
              <AlertDialogDescription>
                Changing your persona will reset the entire chat history to apply the new personality settings. 
                All messages will be deleted. This action cannot be undone.
                <br /><br />
                Do you want to continue?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleCancelPersonaChange}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmPersonaChange}>
                Yes, Change Persona
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Model Change Confirmation Dialog */}
        <AlertDialog open={showModelConfirm} onOpenChange={setShowModelConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Change AI Model?</AlertDialogTitle>
              <AlertDialogDescription>
                Changing the AI model will reset the entire chat history to ensure consistent behavior with the new model. 
                All messages will be deleted. This action cannot be undone.
                <br /><br />
                Do you want to continue?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleCancelModelChange}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmModelChange}>
                Yes, Change Model
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  };
  
  export default ChatSettingsDialog;