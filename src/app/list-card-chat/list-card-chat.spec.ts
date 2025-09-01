import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListCardChat } from './list-card-chat';

describe('ListCardChat', () => {
  let component: ListCardChat;
  let fixture: ComponentFixture<ListCardChat>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListCardChat]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListCardChat);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
