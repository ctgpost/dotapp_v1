import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { 
  Phone, MessageSquare, Plus, Trash2, User, 
  Loader2, X, Check
} from "lucide-react";

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
  created_at: string;
}

interface ContactsManagerProps {
  onOpenChat: (contact: Contact) => void;
}

export function ContactsManager({ onOpenChat }: ContactsManagerProps) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", phone: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      fetchContacts();
    }
  }, [user]);

  const fetchContacts = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("contacts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load contacts");
    } else {
      setContacts(data || []);
    }
    setIsLoading(false);
  };

  const handleAddContact = async () => {
    if (!newContact.name.trim()) {
      toast.error("Please enter a name");
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from("contacts").insert({
      owner_user_id: user?.id,
      contact_name: newContact.name.trim(),
      contact_phone: newContact.phone.trim() || null,
    });

    if (error) {
      toast.error("Failed to add contact");
    } else {
      toast.success("Contact added");
      setNewContact({ name: "", phone: "" });
      setShowAddForm(false);
      fetchContacts();
    }
    setIsSubmitting(false);
  };

  const handleDeleteContact = async (contactId: string) => {
    const { error } = await supabase
      .from("contacts")
      .delete()
      .eq("id", contactId);

    if (error) {
      toast.error("Failed to delete contact");
    } else {
      toast.success("Contact deleted");
      setContacts(prev => prev.filter(c => c.id !== contactId));
    }
  };

  const handleCall = (phone: string) => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    } else {
      toast.error("No phone number available");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <Card className="card-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="w-5 h-5 text-amber-500" />
            My Contacts
          </CardTitle>
          <Button
            variant="golden"
            size="sm"
            onClick={() => setShowAddForm(true)}
            className="gap-1"
          >
            <Plus className="w-4 h-4" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Add Contact Form */}
        {showAddForm && (
          <div className="p-4 bg-secondary/50 rounded-lg space-y-3 animate-fade-up">
            <div className="space-y-2">
              <Label htmlFor="contact-name">Name *</Label>
              <Input
                id="contact-name"
                placeholder="Enter name"
                value={newContact.name}
                onChange={(e) => setNewContact(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact-phone">Phone Number</Label>
              <Input
                id="contact-phone"
                type="tel"
                placeholder="Enter phone number"
                value={newContact.phone}
                onChange={(e) => setNewContact(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="golden"
                size="sm"
                onClick={handleAddContact}
                disabled={isSubmitting}
                className="gap-1"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Save
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowAddForm(false);
                  setNewContact({ name: "", phone: "" });
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Contacts List */}
        {contacts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <User className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No contacts yet</p>
            <p className="text-sm">Add your first contact above</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{contact.contact_name}</p>
                    {contact.contact_phone && (
                      <p className="text-sm text-muted-foreground">{contact.contact_phone}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onOpenChat(contact)}
                    className="h-8 w-8 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </Button>
                  {contact.contact_phone && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleCall(contact.contact_phone!)}
                      className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
                    >
                      <Phone className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteContact(contact.id)}
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
