import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AveroUi } from './avero-ui';

describe('AveroUi', () => {
  let component: AveroUi;
  let fixture: ComponentFixture<AveroUi>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AveroUi],
    }).compileComponents();

    fixture = TestBed.createComponent(AveroUi);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
