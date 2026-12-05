export type SupportMessage = {
  id: string;
  text: string;
  date: string;
  author: string;
  kind: 'customer' | 'reply' | 'note';
  delivery: 'local' | 'awaiting_connection';
};
export type SupportDetails = {
  requesterType: 'customer' | 'merchant';
  requesterId: string;
  orderId: string;
  priority: 'عادية' | 'عالية' | 'عاجلة';
  assignee: string;
  updatedAt: string;
  messages: SupportMessage[];
};