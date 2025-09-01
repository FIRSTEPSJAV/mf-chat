import { Routes } from '@angular/router';
import { ChatContratista } from './chat-contratista/chat-contratista';
import { ChatFreelancer } from './chat-freelancer/chat-freelancer';

export const routes: Routes = [
  {
    path: 'chat-contratista',
    component: ChatContratista,
  },
  {
    path: 'chat-freelancer',
    component: ChatFreelancer,
  },
];
