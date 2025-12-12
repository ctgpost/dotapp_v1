import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  Phone, MessageSquare, Plus, Trash2, User, 
  Loader2, X, Check, Users, Video
} from "lucide-react";

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
  created_at: string;
}

interface ContactsManagerProps {
  onOpenChat: (contact: Contact | Contact[]) => void;
}

export function ContactsManager({ onOpenChat }: ContactsManagerProps) {
  const { user, roles } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", phone: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [isGroupMode, setIsGroupMode] = useState(false);

  const isAdminOrModerator = roles?.some(r => r.role === 'amir' || r.role === 'shura');
  const userUnitId = roles?.[0]?.unit_id;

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

    if (!newContact.phone.trim()) {
      toast.error("Phone number is required for mamur account creation");
      return;
    }

    const phoneDigits = newContact.phone.replace(/\D/g, '');
    if (phoneDigits.length < 6) {
      toast.error("Phone number must have at least 6 digits");
      return;
    }

    setIsSubmitting(true);

    // First insert the contact
    const { data: contactData, error: contactError } = await supabase
      .from("contacts")
      .insert({
        owner_user_id: user?.id,
        contact_name: newContact.name.trim(),
        contact_phone: newContact.phone.trim(),
        unit_id: userUnitId
      })
      .select()
      .single();

    if (contactError) {
      toast.error("Failed to add contact");
      setIsSubmitting(false);
      return;
    }

    // If admin/moderator, create mamur account
    if (isAdminOrModerator && userUnitId) {
      try {
        const { data, error } = await supabase.functions.invoke('create-mamur-account', {
          body: {
            contactName: newContact.name.trim(),
            contactPhone: newContact.phone.trim(),
            unitId: userUnitId,
            ownerUserId: user?.id
          }
        });

        if (error) {
          console.error("Error creating mamur account:", error);
          toast.warning("Contact added but mamur account creation failed");
        } else if (data?.success) {
          const phoneDigits = newContact.phone.replace(/\D/g, '');
          const last6 = phoneDigits.slice(-6).padStart(6, '0');
          toast.success(`Mamur account created! Login: Phone number, Password: ${last6}`, {
            duration: 10000
          });
        }
      } catch (err) {
        console.error("Error invoking function:", err);
      }
    } else {
      toast.success("Contact added");
    }

    setNewContact({ name: "", phone: "" });
    setShowAddForm(false);
    fetchContacts();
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
      setSelectedContacts(prev => prev.filter(id => id !== contactId));
    }
  };

  const handleCall = (phone: string) => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    } else {
      toast.error("No phone number available");
    }
  };

  const handleVideoCall = (contact: Contact) => {
    if (contact.contact_phone) {
      // For now, open WhatsApp video call if available
      window.open(`https://wa.me/${contact.contact_phone.replace(/\D/g, '')}?video=true`, '_blank');
    } else {
      toast.error("No phone number available for video call");
    }
  };

  const toggleContactSelection = (contactId: string) => {
    setSelectedContacts(prev => 
      prev.includes(contactId) 
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  const handleGroupAction = (action: 'chat' | 'call') => {
    const selected = contacts.filter(c => selectedContacts.includes(c.id));
    if (selected.length === 0) {
      toast.error("Please select at least one contact");
      return;
    }

    if (action === 'chat') {
      onOpenChat(selected);
    } else {
      // Group call - for now just call the first one
      const firstWithPhone = selected.find(c => c.contact_phone);
      if (firstWithPhone?.contact_phone) {
        handleCall(firstWithPhone.contact_phone);
      } else {
        toast.error("No phone numbers available");
      }
    }
    setSelectedContacts([]);
    setIsGroupMode(false);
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
          <div className="flex gap-2">
            {contacts.length > 0 && (
              <Button
                variant={isGroupMode ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setIsGroupMode(!isGroupMode);
                  setSelectedContacts([]);
                }}
                className="gap-1"
              >
                <Users className="w-4 h-4" />
                {isGroupMode ? "Cancel" : "Group"}
              </Button>
            )}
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
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Group Action Bar */}
        {isGroupMode && selectedContacts.length > 0 && (
          <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg animate-fade-up">
            <span className="text-sm font-medium">
              {selectedContacts.length} selected
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleGroupAction('chat')}
                className="gap-1"
              >
                <MessageSquare className="w-4 h-4" />
                Group Chat
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleGroupAction('call')}
                className="gap-1"
              >
                <Phone className="w-4 h-4" />
                Call
              </Button>
            </div>
          </div>
        )}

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
              <Label htmlFor="contact-phone">Phone Number *</Label>
              <Input
                id="contact-phone"
                type="tel"
                placeholder="Enter phone number (min 6 digits)"
                value={newContact.phone}
                onChange={(e) => setNewContact(prev => ({ ...prev, phone: e.target.value }))}
              />
              {isAdminOrModerator && (
                <p className="text-xs text-muted-foreground">
                  📱 A mamur account will be created. Password: last 6 digits of phone number.
                </p>
              )}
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
                className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                  selectedContacts.includes(contact.id) 
                    ? 'bg-amber-100 dark:bg-amber-900/30' 
                    : 'bg-secondary/30 hover:bg-secondary/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  {isGroupMode && (
                    <Checkbox
                      checked={selectedContacts.includes(contact.id)}
                      onCheckedChange={() => toggleContactSelection(contact.id)}
                    />
                  )}
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{contact.contact_name}</p>
                    {contact.contact_phone && (
                      <p className="text-sm text-muted-foreground">{contact.contact_phone}</p>
                    )}
                    {contact.contact_user_id && (
                      <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                        Mamur Account
                      </span>
                    )}
                  </div>
                </div>
                {!isGroupMode && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onOpenChat(contact)}
                      className="h-8 w-8 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
                      title="Text Message"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </Button>
                    {contact.contact_phone && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleCall(contact.contact_phone!)}
                          className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
                          title="Voice Call"
                        >
                          <Phone className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleVideoCall(contact)}
                          className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-100"
                          title="Video Call"
                        >
                          <Video className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteContact(contact.id)}
                      className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
