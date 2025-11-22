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
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";

interface GroupChatSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: any;
  models: any[];
  selectedModel: string;
  personalities: any[]; // 🆕 NEW
  selectedPersona: string; // 🆕 NEW
  onPersonaChange: (value: string) => void; // 🆕 NEW
  onBackgroundChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetChat: () => void;
  onModelChange: (value: string) => void;
}

const GroupChatSettingsDialog = ({
  open,
  onOpenChange,
  group,
  models,
  selectedModel,
  personalities, // 🆕 NEW
  selectedPersona, // 🆕 NEW
  onPersonaChange, // 🆕 NEW
  onBackgroundChange,
  onResetChat,
  onModelChange,
}: GroupChatSettingsDialogProps) => {
  const [showModelConfirm, setShowModelConfirm] = useState(false);
  const [pendingModelId, setPendingModelId] = useState<string>("");
  const [showPersonaConfirm, setShowPersonaConfirm] = useState(false); // 🆕 NEW
  const [pendingPersonaId, setPendingPersonaId] = useState<string>(""); // 🆕 NEW

  const handleModelSelectChange = (value: string) => {
    if (value !== selectedModel) {
      setPendingModelId(value);
      setShowModelConfirm(true);
    }
  };

  const handleConfirmModelChange = async () => {
    await onResetChat();
    onModelChange(pendingModelId);
    setShowModelConfirm(false);
    setPendingModelId("");
  };

  const handleCancelModelChange = () => {
    setShowModelConfirm(false);
    setPendingModelId("");
  };

  // 🆕 NEW: Persona change handlers
  const handlePersonaSelectChange = (value: string) => {
    if (value !== selectedPersona) {
      setPendingPersonaId(value);
      setShowPersonaConfirm(true);
    }
  };

  const handleConfirmPersonaChange = async () => {
    await onResetChat();
    onPersonaChange(pendingPersonaId);
    setShowPersonaConfirm(false);
    setPendingPersonaId("");
  };

  const handleCancelPersonaChange = () => {
    setShowPersonaConfirm(false);
    setPendingPersonaId("");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Group Chat Settings</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Group Info */}
            <div>
              <h3 className="font-semibold mb-4">Group Information</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium">Name</p>
                  <p className="text-sm text-muted-foreground">{group.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Description</p>
                  <p className="text-sm text-muted-foreground">
                    {group.description}
                  </p>
                </div>
                {group.scenario && (
                  <div>
                    <p className="text-sm font-medium">Scenario</p>
                    <p className="text-sm text-muted-foreground">
                      {group.scenario}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Characters in Group */}
            <div className="border-t pt-6">
              <h3 className="font-semibold mb-4">
                Characters ({group.members?.length || 0})
              </h3>
              <ScrollArea className="h-[200px] border rounded-md p-4">
                <div className="space-y-3">
                  {group.members?.map((member: any) => (
                    <div
                      key={member.character.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50"
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={member.character.imageUrl} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {member.character.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{member.character.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {member.character.title}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Model Selection */}
            <div className="border-t pt-6">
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

            {/* 🆕 NEW: Persona Selection */}
            <div className="border-t pt-6">
              <h3 className="font-semibold mb-4">Select Your Persona</h3>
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
              <p className="text-sm text-muted-foreground mb-4">
                This will delete all messages and restart the conversation with welcome
                messages from all characters.
              </p>
              <Button
                onClick={onResetChat}
                variant="destructive"
                className="w-full"
              >
                Reset Group Chat
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Model Change Confirmation Dialog */}
      <AlertDialog open={showModelConfirm} onOpenChange={setShowModelConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change AI Model?</AlertDialogTitle>
            <AlertDialogDescription>
              Changing the AI model will reset the entire chat history to ensure
              consistent behavior with the new model. All messages will be deleted and
              the conversation will restart with welcome messages.
              <br />
              <br />
              This action cannot be undone. Do you want to continue?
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

      {/* 🆕 NEW: Persona Change Confirmation Dialog */}
      <AlertDialog open={showPersonaConfirm} onOpenChange={setShowPersonaConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change Persona?</AlertDialogTitle>
            <AlertDialogDescription>
              Changing your persona will reset the entire chat history to apply the new personality settings. 
              All messages will be deleted and the conversation will restart with welcome messages.
              <br /><br />
              This action cannot be undone. Do you want to continue?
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
    </>
  );
};

export default GroupChatSettingsDialog;