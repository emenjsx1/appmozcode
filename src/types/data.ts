// src/types/data.ts

// Tipos de dados do aplicativo (Interfaces)

export interface Product {
    id: string;
    name: string;
    price: number;
    description: string;
    image_url: string;
    created_at: string;
}

export interface UserProfile {
    id: string; // Corresponde ao user.id do Supabase
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
    updated_at: string | null;
}

export interface Order {
    id: string;
    user_id: string;
    product_id: string;
    quantity: number;
    status: 'pending' | 'completed' | 'shipped' | 'cancelled';
    created_at: string;
}

export interface Favorite {
    id: string;
    user_id: string;
    product_id: string;
    created_at: string;
}

export interface Affiliate {
    id: string;
    user_id: string;
    referral_code: string;
    earnings: number;
    created_at: string;
}

export interface Ticket {
    id: string;
    user_id: string;
    subject: string;
    status: 'open' | 'closed' | 'pending';
    created_at: string;
}

export interface Message {
    id: string;
    ticket_id: string;
    sender_id: string;
    content: string;
    created_at: string;
}