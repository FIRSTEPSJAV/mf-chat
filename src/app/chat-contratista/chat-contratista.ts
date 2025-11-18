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
    console.log('🔵 ngOnInit ejecutado');
    console.log('🔵 Username:', this.username);
    
    if (!this.username) {
      console.log('🔴 No hay username, redirigiendo a login');
      window.location.href = '/login';
      return;
    }
    
    this.fetchUsers();
    this.connect();
  }

  // 🔌 Conexión SockJS/STOMP
  connect() {
    console.log('🟡 Intentando conectar WebSocket...');
    const socketUrl = `${environment.apiUrl}/api/ms-chat/chat?username=${encodeURIComponent(this.username)}`;
    console.log('🟡 URL del WebSocket:', socketUrl);
    
    try {
      const socket = new SockJS(socketUrl);
      this.stompClient = Stomp.over(socket);
      console.log('🟢 SockJS creado correctamente');

      this.stompClient.connect({}, (frame: any) => {
        console.log('✅ Conectado al servidor:', frame);

        // 👇 Suscripción a la lista de usuarios (sin environment)
        this.stompClient.subscribe('/topic/users', (msg: any) => {
          console.log('📨 Mensaje recibido en /topic/users:', msg.body);
          try {
            this.users = JSON.parse(msg.body);
            console.log('🟢 Usuarios actualizados:', this.users);
          } catch (error) {
            console.error('🔴 Error parseando usuarios:', error);
          }
        });
      }, (error: any) => {
        console.error('🔴 Error en conexión STOMP:', error);
      });
    } catch (error) {
      console.error('🔴 Error creando SockJS:', error);
    }
  }

  // 👥 Cargar lista inicial de usuarios
  fetchUsers() {
    const usersUrl = `${environment.apiUrl}/api/ms-chat/api/users`;
    console.log('🟡 Fetching usuarios desde:', usersUrl);
    
    fetch(usersUrl)
      .then((r) => {
        console.log('🟢 Response status:', r.status);
        if (!r.ok) {
          throw new Error(`HTTP error! status: ${r.status}`);
        }
        return r.json();
      })
      .then((users) => {
        console.log('🟢 Usuarios obtenidos:', users);
        this.users = users;
      })
      .catch((error) => {
        console.error('🔴 Error fetching usuarios:', error);
      });
  }

  // 💬 Seleccionar usuario
  selectRecipient(recipient: string) {
    console.log('🟡 Seleccionando recipiente:', recipient);
    this.selectedRecipient = recipient;
    this.subscribeToRoom(recipient);
  }

  // 🔔 Suscribirse a sala
  subscribeToRoom(recipient: string) {
    console.log('🟡 Suscribiendo a room para:', recipient);
    
    if (this.currentRoomSubscription) {
      console.log('🟡 Desuscribiendo de room anterior');
      this.currentRoomSubscription.unsubscribe();
    }

    const roomUrl = `${environment.apiUrl}/api/ms-chat/api/room/${this.username}/${recipient}`;
    console.log('🟡 Obteniendo room ID desde:', roomUrl);
    
    fetch(roomUrl)
      .then((r) => {
        console.log('🟢 Response status room:', r.status);
        if (!r.ok) {
          throw new Error(`HTTP error! status: ${r.status}`);
        }
        return r.text();
      })
      .then((roomId) => {
        console.log('🟢 Room ID obtenido:', roomId);
        this.currentRoomId = roomId;

        // 🗂️ Cargar historial
        const historyUrl = `${environment.apiUrl}/api/ms-chat/api/room/${roomId}/history`;
        console.log('🟡 Cargando historial desde:', historyUrl);
        
        fetch(historyUrl)
          .then((r) => {
            console.log('🟢 Response status historial:', r.status);
            if (!r.ok) {
              throw new Error(`HTTP error! status: ${r.status}`);
            }
            return r.json();
          })
          .then((messages) => {
            console.log('🟢 Historial obtenido:', messages);
            this.chatHistory[roomId] = messages;
            this.messages = messages.map((m: any) => ({
              text: m.content,
              isMine: m.sender === this.username,
            }));
            console.log('🟢 Mensajes procesados:', this.messages);
          })
          .catch((error) => {
            console.error('🔴 Error cargando historial:', error);
          });

        // 🔄 Suscripción a mensajes en tiempo real
        const subscriptionPath = `/user/queue/room/${roomId}`;
        console.log('🟡 Suscribiendo a:', subscriptionPath);
        
        this.currentRoomSubscription = this.stompClient.subscribe(
          subscriptionPath,
          (msg: any) => {
            console.log('📨 Mensaje recibido en tiempo real:', msg.body);
            try {
              const message = JSON.parse(msg.body);
              console.log('🟢 Mensaje parseado:', message);
              this.messages.push({
                text: message.content,
                isMine: message.sender === this.username,
              });
              console.log('🟢 Mensajes actualizados:', this.messages);
            } catch (error) {
              console.error('🔴 Error parseando mensaje en tiempo real:', error);
            }
          }
        );
        console.log('🟢 Suscripción creada correctamente');
      })
      .catch((error) => {
        console.error('🔴 Error obteniendo room ID:', error);
      });
  }

  // ✉️ Enviar mensaje
  sendMessage(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    const content = input.value.trim();
    console.log('🟡 Intentando enviar mensaje:', { content, selectedRecipient: this.selectedRecipient, currentRoomId: this.currentRoomId });
    
    if (!content) {
      console.log('🔴 Contenido vacío, no se envía');
      return;
    }
    if (!this.selectedRecipient) {
      console.log('🔴 No hay recipiente seleccionado');
      return;
    }
    if (!this.currentRoomId) {
      console.log('🔴 No hay room ID');
      return;
    }

    const message = {
      sender: this.username,
      recipient: this.selectedRecipient,
      content,
      chatRoomId: this.currentRoomId,
    };

    console.log('🟡 Enviando mensaje STOMP:', message);
    
    try {
      // 👇 Enviar por STOMP (ruta relativa)
      this.stompClient.send('/app/sendMessage', {}, JSON.stringify(message));
      console.log('✅ Mensaje enviado correctamente');
    } catch (error) {
      console.error('🔴 Error enviando mensaje STOMP:', error);
    }

    input.value = '';
  }

  logout() {
    console.log('🟡 Cerrando sesión');
    localStorage.removeItem('chatUsername');
    window.location.href = '/login';
  }
}