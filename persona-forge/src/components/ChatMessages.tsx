import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { Message } from "@/types/character";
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

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
  backgroundImage: string;
  onDeleteMessage: (messageId: string) => void;
}

const ChatMessages = ({ messages, isLoading, backgroundImage, onDeleteMessage }: ChatMessagesProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [messageCount, setMessageCount] = useState(0);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleDeleteClick = (messageId: string) => {
    const messageIndex = messages.findIndex((msg) => msg.id === messageId);
    const count = messages.length - messageIndex;
    setMessageCount(count);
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
                className={`flex gap-2 ${
                  message.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`relative group max-w-[70%] rounded-2xl px-4 py-2 backdrop-blur-sm ${
                    message.sender === "user"
                      ? "bg-primary/5 text-primary-foreground"
                      : "bg-card/5"
                  }`}
                  style={{
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  <p className="text-sm whitespace-pre-wrap">
                    {message.content.split(/(\*[^*]+\*)/).map((part, index) => {
                      if (part.startsWith('*') && part.endsWith('*')) {
                        return (
                          <span key={index} style={{ color: '#FFCE94' }}>
                            {part}
                          </span>
                        );
                      }
                      return part;
                    })}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80"
                    onClick={() => handleDeleteClick(message.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-2 justify-start">
                <div className="max-w-[70%] rounded-2xl px-4 py-2 bg-card/5 backdrop-blur-sm" style={{ boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)' }}>
                  <p className="text-sm text-muted-foreground">Typing...</p>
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
              This will delete this message and all {messageCount - 1} message{messageCount - 1 !== 1 ? 's' : ''} after it.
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
              Delete {messageCount} Message{messageCount !== 1 ? 's' : ''}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ChatMessages;