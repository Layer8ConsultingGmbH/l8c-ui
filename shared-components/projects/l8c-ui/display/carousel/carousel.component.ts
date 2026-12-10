import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  effect,
  input,
  output,
  untracked,
  ContentChildren,
  QueryList,
  AfterContentInit,
} from '@angular/core';
import { L8cCarouselSlideComponent } from './carousel-slide.component';
import { BooleanInput, booleanInput, NumberInput, numberInput } from '@l8c/ui/internal';

/** Shows one projected l8c-carousel-slide at a time, with optional arrows and indicators */
@Component({
  selector: 'l8c-carousel',
  templateUrl: './carousel.component.html',
  styleUrls: ['./carousel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cCarouselComponent implements AfterContentInit {
  @ContentChildren(L8cCarouselSlideComponent) slides!: QueryList<L8cCarouselSlideComponent>;

  /** Zero-based index of the visible slide */
  readonly currentSlide = input<number, NumberInput>(0, {
    transform: numberInput('l8c-carousel', 'currentSlide', 0, { min: 0, integer: true }),
  });
  readonly showNavigation = input<boolean, BooleanInput>(true, {
    transform: booleanInput('l8c-carousel', 'showNavigation', true),
  });
  readonly showIndicators = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-carousel', 'showIndicators'),
  });
  /** In milliseconds */
  readonly animationDuration = input<number, NumberInput>(300, {
    transform: numberInput('l8c-carousel', 'animationDuration', 300, { min: 0 }),
  });

  readonly slideChange = output<number>();

  readonly internalSlide = signal<number>(0);
  readonly totalSlides = signal<number>(0);

  readonly canGoBack = computed(() => this.internalSlide() > 0);
  readonly canGoForward = computed(() => this.internalSlide() < this.totalSlides() - 1);
  readonly slideIndicators = computed(() =>
    Array.from({ length: this.totalSlides() }, (_, i) => i),
  );

  constructor() {
    effect(() => {
      const value = this.currentSlide();
      untracked(() => {
        this.internalSlide.set(value);
        if (this.slides && this.slides.length > 0) {
          this.updateSlideVisibility();
        }
      });
    });
  }

  ngAfterContentInit(): void {
    this.totalSlides.set(this.slides.length);
    this.updateSlideVisibility();

    this.slides.changes.subscribe(() => {
      this.totalSlides.set(this.slides.length);
      this.updateSlideVisibility();
    });
  }

  private updateSlideVisibility(): void {
    this.slides.forEach((slide, index) => {
      const slideElement = slide.elementRef.nativeElement.querySelector('.carousel-slide');
      if (slideElement) {
        if (index === this.internalSlide()) {
          slideElement.classList.add('active');
          slideElement.classList.remove('inactive');
        } else {
          slideElement.classList.remove('active');
          slideElement.classList.add('inactive');
        }
      }
    });
  }

  goToSlide(index: number): void {
    if (index >= 0 && index < this.totalSlides()) {
      this.internalSlide.set(index);
      this.updateSlideVisibility();
      this.slideChange.emit(index);
    }
  }

  next(): void {
    if (this.canGoForward()) {
      this.goToSlide(this.internalSlide() + 1);
    }
  }

  previous(): void {
    if (this.canGoBack()) {
      this.goToSlide(this.internalSlide() - 1);
    }
  }
}
