import { Component } from '@angular/core';
import { LucideAngularModule, Plus, Search, Send } from 'lucide-angular';
import { Message } from '../message/message';
import { ListCardChat } from '../list-card-chat/list-card-chat';

@Component({
  selector: 'app-chat-contratista',
  imports: [LucideAngularModule, Message, ListCardChat],
  templateUrl: './chat-contratista.html',
  styleUrl: './chat-contratista.css'
})
export class ChatContratista {
  readonly SearchIcon = Search;
  readonly SendIcon = Send;

}
