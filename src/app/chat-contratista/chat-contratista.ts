import { Component, OnInit, OnDestroy } from '@angular/core';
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

interface ChatMessage {
  sender: string;
  recipient: string;
  content: string;
  chatRoomId: string;
  timestamp?: Date;
}

@Component({
  selector: 'app-chat-contratista',
  imports: [LucideAngularModule, Message, CommonModule],
  templateUrl: './chat-contratista.html',
  styleUrl: './chat-contratista.css',
})
export class ChatContratista implements OnInit, OnDestroy {
  readonly SearchIcon = Search;
  readonly SendIcon = Send;

  stompClient: any = null;
  username: string = localStorage.getItem('username') || 'contratista'; // Cambiado a 'contratista'
  selectedRecipient: string | null = null;
  users: User[] = [];
  messages: { text: string; isMine: boolean; timestamp?: Date }[] = [];

  currentRoomId: string | null = null;
  currentRoomSubscription: any = null;
  chatHistory: Record<string, any[]> = {};
  
  isConnected: boolean = false;
  connectionAttempts: number = 0;
  maxConnectionAttempts: number = 3;

  ngOnInit() {
    if (!this.username) {
      window.location.href = '/login';
    }
    this.connect();
  }

  ngOnDestroy() {
    this.disconnect();
  }

  // 🔌 Conexión SockJS/STOMP mejorada
  connect() {
    try {
      // URL corregida - usa el endpoint base sin parámetros adicionales
      const socketUrl = `${environment.apiUrl}/api/ms-chat/chat`;
      console.log('🔄 Conectando a:', socketUrl);
      
      const socket = new SockJS(socketUrl);
      this.stompClient = Stomp.over(socket);
      
      // Configurar headers
      const headers = {
        'username': this.username
      };

      // Deshabilitar logs debug si no son necesarios
      this.stompClient.debug = null;

      this.stompClient.connect(headers, 
        (frame: any) => {
          console.log('✅ Conectado al servidor STOMP:', frame);
          this.isConnected = true;
          this.connectionAttempts = 0;
          
          this.setupSubscriptions();
          this.fetchUsers();
        },
        (error: any) => {
          console.error('❌ Error de conexión STOMP:', error);
          this.isConnected = false;
          this.handleConnectionError();
        }
      );

    } catch (error) {
      console.error('❌ Error al crear conexión SockJS:', error);
      this.handleConnectionError();
    }
  }

  // 🔄 Configurar suscripciones
  private setupSubscriptions() {
    // Suscripción a lista de usuarios
    this.stompClient.subscribe('/topic/users', (msg: any) => {
      try {
        const users = JSON.parse(msg.body);
        console.log('👥 Usuarios recibidos:', users);
        this.users = users;
      } catch (error) {
        console.error('Error al procesar usuarios:', error);
      }
    });

    // Suscripción a errores
    this.stompClient.subscribe('/user/queue/errors', (msg: any) => {
      console.error('Error del servidor:', msg.body);
    });
  }

  // 🚨 Manejar errores de conexión
  private handleConnectionError() {
    this.connectionAttempts++;
    if (this.connectionAttempts <= this.maxConnectionAttempts) {
      console.log(`🔄 Reintentando conexión (${this.connectionAttempts}/${this.maxConnectionAttempts})...`);
      setTimeout(() => this.connect(), 3000);
    } else {
      console.error('❌ Máximo de intentos de conexión alcanzado');
      // Mostrar mensaje al usuario
      alert('No se pudo conectar al chat. Por favor, recarga la página.');
    }
  }

  // 👥 Cargar lista inicial de usuarios (método mejorado)
  fetchUsers() {
    fetch(`${environment.apiUrl}/api/ms-chat/api/users`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(users => {
      console.log('Usuarios cargados:', users);
      this.users = users;
    })
    .catch(error => {
      console.error('Error al cargar usuarios:', error);
    });
  }

  // 💬 Seleccionar usuario
  selectRecipient(recipient: string) {
    if (recipient === this.username) {
      console.warn('No puedes chatear contigo mismo');
      return;
    }
    
    this.selectedRecipient = recipient;
    this.subscribeToRoom(recipient);
  }

  // 🔔 Suscribirse a sala (método mejorado)
  subscribeToRoom(recipient: string) {
    if (!this.isConnected) {
      console.error('No hay conexión STOMP activa');
      return;
    }

    // Cancelar suscripción anterior
    if (this.currentRoomSubscription) {
      this.currentRoomSubscription.unsubscribe();
      this.currentRoomSubscription = null;
    }

    // Obtener room ID
    fetch(`${environment.apiUrl}/api/ms-chat/api/room/${this.username}/${recipient}`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.text();
      })
      .then(roomId => {
        console.log('Room ID obtenido:', roomId);
        this.currentRoomId = roomId;
        
        // Cargar historial
        this.loadChatHistory(roomId);
        
        // Suscribirse a mensajes en tiempo real
        this.subscribeToRoomMessages(roomId);
      })
      .catch(error => {
        console.error('Error al obtener room ID:', error);
      });
  }

  // 📜 Cargar historial del chat
  private loadChatHistory(roomId: string) {
    fetch(`${environment.apiUrl}/api/ms-chat/api/room/${roomId}/history`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(messages => {
        console.log('Historial cargado:', messages);
        this.chatHistory[roomId] = messages;
        this.messages = messages.map((m: any) => ({
          text: m.content,
          isMine: m.sender === this.username,
          timestamp: m.timestamp ? new Date(m.timestamp) : new Date()
        }));
      })
      .catch(error => {
        console.error('Error al cargar historial:', error);
        this.messages = [];
      });
  }

  // 🔄 Suscribirse a mensajes de la sala
  private subscribeToRoomMessages(roomId: string) {
    if (!this.stompClient || !this.isConnected) {
      console.error('STOMP client no está conectado');
      return;
    }

    this.currentRoomSubscription = this.stompClient.subscribe(
      `/user/queue/room/${roomId}`,
      (msg: any) => {
        try {
          const message = JSON.parse(msg.body);
          console.log('Nuevo mensaje recibido:', message);
          
          this.messages.push({
            text: message.content,
            isMine: message.sender === this.username,
            timestamp: new Date()
          });
          
          // Trigger change detection
          this.messages = [...this.messages];
        } catch (error) {
          console.error('Error al procesar mensaje:', error);
        }
      },
      (error: any) => {
        console.error('Error en suscripción a sala:', error);
      }
    );
  }

  // ✉️ Enviar mensaje (método mejorado)
  sendMessage(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    
    const content = input.value.trim();
    if (!content) {
      console.warn('Mensaje vacío');
      return;
    }
    
    if (!this.selectedRecipient || !this.currentRoomId) {
      console.error('No hay destinatario o room ID seleccionado');
      return;
    }

    if (!this.isConnected) {
      console.error('No hay conexión activa');
      alert('No hay conexión con el servidor. Por favor, intenta nuevamente.');
      return;
    }

    const message: ChatMessage = {
      sender: this.username,
      recipient: this.selectedRecipient,
      content: content,
      chatRoomId: this.currentRoomId
    };

    console.log('Enviando mensaje:', message);

    try {
      this.stompClient.send('/app/sendMessage', {}, JSON.stringify(message));
      
      // Agregar mensaje localmente inmediatamente
      this.messages.push({
        text: content,
        isMine: true,
        timestamp: new Date()
      });
      
      // Limpiar input
      input.value = '';
      
      // Trigger change detection
      this.messages = [...this.messages];
      
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      alert('Error al enviar mensaje. Por favor, intenta nuevamente.');
    }
  }

  // 🔌 Desconectar
  disconnect() {
    if (this.currentRoomSubscription) {
      this.currentRoomSubscription.unsubscribe();
    }
    
    if (this.stompClient && this.isConnected) {
      this.stompClient.disconnect();
    }
    
    this.isConnected = false;
    console.log('🔌 Desconectado del servidor STOMP');
  }

  // 🔄 Reconectar manualmente
  reconnect() {
    this.disconnect();
    this.connectionAttempts = 0;
    setTimeout(() => this.connect(), 1000);
  }

  logout() {
    this.disconnect();
    localStorage.removeItem('username');
    window.location.href = '/login';
  }
}