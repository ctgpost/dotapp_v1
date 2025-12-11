import { useState } from "react";
import { ContactsManager } from "./ContactsManager";
import { ChatPanel } from "./ChatPanel";

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

export function CommunicationPanel() {
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  if (selectedContact) {
    return (
      <ChatPanel
        contact={selectedContact}
        onClose={() => setSelectedContact(null)}
      />
    );
  }

  return (
    <ContactsManager
      onOpenChat={(contact) => setSelectedContact(contact as Contact)}
    />
  );
}
