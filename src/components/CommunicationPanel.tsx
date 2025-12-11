import { useState } from "react";
import { ContactsManager } from "./ContactsManager";
import { ChatPanel } from "./ChatPanel";
import { GroupChatPanel } from "./GroupChatPanel";

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

export function CommunicationPanel() {
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [groupContacts, setGroupContacts] = useState<Contact[]>([]);

  const handleOpenChat = (contact: Contact | Contact[]) => {
    if (Array.isArray(contact)) {
      setGroupContacts(contact);
      setSelectedContact(null);
    } else {
      setSelectedContact(contact);
      setGroupContacts([]);
    }
  };

  if (groupContacts.length > 0) {
    return (
      <GroupChatPanel
        contacts={groupContacts}
        onClose={() => setGroupContacts([])}
      />
    );
  }

  if (selectedContact) {
    return (
      <ChatPanel
        contact={selectedContact}
        onClose={() => setSelectedContact(null)}
      />
    );
  }

  return (
    <ContactsManager onOpenChat={handleOpenChat} />
  );
}
