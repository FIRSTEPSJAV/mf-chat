import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatContratista } from './chat-contratista';

describe('ChatContratista', () => {
  let component: ChatContratista;
  let fixture: ComponentFixture<ChatContratista>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatContratista]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ChatContratista);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
