import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatFreelancer } from './chat-freelancer';

describe('ChatFreelancer', () => {
  let component: ChatFreelancer;
  let fixture: ComponentFixture<ChatFreelancer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatFreelancer]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ChatFreelancer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
