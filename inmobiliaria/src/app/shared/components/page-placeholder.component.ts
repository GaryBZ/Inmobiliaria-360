import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [RouterLink],
  templateUrl: './page-placeholder.component.html',
  styleUrl: './page-placeholder.component.css',
})
export class PagePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = computed(() => this.route.snapshot.data['title'] as string);
  readonly description = computed(() => this.route.snapshot.data['description'] as string);
  readonly isNotFound = computed(() => this.route.snapshot.data['notFound'] === true);
}
