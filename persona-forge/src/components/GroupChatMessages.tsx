import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { X } from "lucide-react";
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

interface GroupMessage {
  id: string;
  content: string;
  senderType: "USER" | "CHARACTER" | "SYSTEM";
  timestamp: Date;
  character?: {
    id: string;
    name: string;
    imageUrl?: string;
  };
}

interface GroupChatMessagesProps {
  messages: GroupMessage[];
  isLoading: boolean;
  backgroundImage: string;
  onDeleteMessage: (messageId: string) => void;
}

const GroupChatMessages = ({
  messages,
  isLoading,
  backgroundImage,
  onDeleteMessage,
}: GroupChatMessagesProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleDeleteClick = (messageId: string) => {
    setMessageToDelete(messageId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (messageToDelete) {
      onDeleteMessage(messageToDelete);
      setDeleteDialogOpen(false);
      setMessageToDelete(null);
    }
  };

  return (
    <>
      <div
        className="flex-1 overflow-y-auto"
        style={{
          backgroundImage: backgroundImage ? `url(${backgroundImage})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="container mx-auto px-4 py-6 max-w-4xl">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.senderType === "USER" ? "justify-end" : "justify-start"
                }`}
              >
                {message.senderType === "CHARACTER" && message.character && (
                  <Avatar className="h-8 w-8 mt-1">
                    <AvatarImage src={message.character.imageUrl} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {message.character.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div
                  className={`relative group max-w-[70%] ${
                    message.senderType === "USER" ? "order-first" : ""
                  }`}
                >
                  {message.senderType === "CHARACTER" && message.character && (
                    <p className="text-xs font-medium text-muted-foreground mb-1 ml-1">
                      {message.character.name}
                    </p>
                  )}

                  <div
                    className={`rounded-2xl px-4 py-2 backdrop-blur-sm ${
                      message.senderType === "USER"
                        ? "bg-primary/5 text-primary-foreground"
                        : "bg-card/5"
                    }`}
                    style={{
                      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
                    }}
                  >
                    <p className="text-sm whitespace-pre-wrap">
                      {message.content.split(/(\*[^*]+\*)/).map((part, index) => {
                        if (part.startsWith("*") && part.endsWith("*")) {
                          return (
                            <span key={index} style={{ color: "#FFCE94" }}>
                              {part}
                            </span>
                          );
                        }
                        return part;
                      })}
                    </p>

                    {message.senderType !== "SYSTEM" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80"
                        onClick={() => handleDeleteClick(message.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="h-8 w-8 mt-1" /> {/* Spacer for alignment */}
                <div>
                  <div
                    className="max-w-[70%] rounded-2xl px-4 py-2 bg-card/5 backdrop-blur-sm"
                    style={{ boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)" }}
                  >
                    <p className="text-sm text-muted-foreground">
                      Characters are responding...
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Message?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete this message and all messages after it.
              <br />
              <span className="text-destructive font-semibold mt-2 block">
                This action cannot be undone.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete Messages
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default GroupChatMessages;