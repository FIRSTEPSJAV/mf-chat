import { Component, OnInit } from '@angular/core';
import { LucideAngularModule, Search, Send } from 'lucide-angular';
import { Message } from '../message/message';
import { CommonModule } from '@angular/common';
import { environment } from '../../environments/environment';

declare var SockJS: any;
declare var Stomp: any;

interface User {
  username: string;
  status: 'CONNECTED' | 'DISCONNECTED';
}

@Component({
  selector: 'app-chat-contratista',
  imports: [LucideAngularModule, Message, CommonModule],
  templateUrl: './chat-contratista.html',
  styleUrl: './chat-contratista.css',
})
export class ChatContratista implements OnInit {
  readonly SearchIcon = Search;
  readonly SendIcon = Send;

  stompClient: any = null;
  username: string = localStorage.getItem('username') || 'andres';
  selectedRecipient: string | null = null;
  users: User[] = [];
  messages: { text: string; isMine: boolean }[] = [];

  currentRoomId: string | null = null;
  currentRoomSubscription: any = null;
  chatHistory: Record<string, any[]> = {};

  ngOnInit() {
    if (!this.username) {
      window.location.href = '/login';
    }
    this.fetchUsers();
    this.connect();
  }

  // 🔌 Conexión SockJS/STOMP
  connect() {
    const socket = new SockJS(`${environment.apiUrl}/chat?username=${encodeURIComponent(this.username)}`);
    this.stompClient = Stomp.over(socket);

    this.stompClient.connect({}, (frame: any) => {
      console.log('✅ Conectado al servidor:', frame);

      // 👇 Suscripción a la lista de usuarios (sin environment)
      this.stompClient.subscribe('/topic/users', (msg: any) => {
        this.users = JSON.parse(msg.body);
      });
    });
  }

  // 👥 Cargar lista inicial de usuarios
  fetchUsers() {
    fetch(`${environment.apiUrl}/api/users`)
      .then((r) => r.json())
      .then((users) => {
        this.users = users;
      });
  }

  // 💬 Seleccionar usuario
  selectRecipient(recipient: string) {
    this.selectedRecipient = recipient;
    this.subscribeToRoom(recipient);
  }

  // 🔔 Suscribirse a sala
  subscribeToRoom(recipient: string) {
    if (this.currentRoomSubscription) {
      this.currentRoomSubscription.unsubscribe();
    }

    fetch(`${environment.apiUrl}/api/room/${this.username}/${recipient}`)
      .then((r) => r.text())
      .then((roomId) => {
        this.currentRoomId = roomId;

        // 🗂️ Cargar historial
        fetch(`${environment.apiUrl}/api/room/${roomId}/history`)
          .then((r) => r.json())
          .then((messages) => {
            this.chatHistory[roomId] = messages;
            this.messages = messages.map((m: any) => ({
              text: m.content,
              isMine: m.sender === this.username,
            }));
          });

        // 🔄 Suscripción a mensajes en tiempo real
        this.currentRoomSubscription = this.stompClient.subscribe(
          `/user/queue/room/${roomId}`,
          (msg: any) => {
            const message = JSON.parse(msg.body);
            this.messages.push({
              text: message.content,
              isMine: message.sender === this.username,
            });
          }
        );
      });
  }

  // ✉️ Enviar mensaje
  sendMessage(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || !this.selectedRecipient || !this.currentRoomId) return;

    const message = {
      sender: this.username,
      recipient: this.selectedRecipient,
      content,
      chatRoomId: this.currentRoomId,
    };

    // 👇 Enviar por STOMP (ruta relativa)
    this.stompClient.send('/app/sendMessage', {}, JSON.stringify(message));

    this.messages.push({ text: content, isMine: true });
    input.value = '';
  }

  logout() {
    localStorage.removeItem('chatUsername');
    window.location.href = '/login';
  }
}
