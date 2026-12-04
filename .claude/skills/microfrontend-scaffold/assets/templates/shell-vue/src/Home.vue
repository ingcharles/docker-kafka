<script setup lang="ts">
import { inject } from 'vue';
import { GROUPS } from './keys';

defineProps<{ name?: string }>();
const groups = inject(GROUPS)!;
</script>

<template>
  <h1>Hola, {{ name }}</h1>
  <p class="lead">Estos son tus módulos. Elige uno para abrirlo.</p>
  <p v-if="groups && groups.length === 0">No tienes módulos asignados. Pide acceso al administrador.</p>
  <div class="cards">
    <RouterLink
      v-for="g in groups ?? []"
      :key="g.name"
      :to="`/${g.name}${g.items[0] ? `/${g.items[0].path}` : ''}`"
      class="card"
    >
      <span class="card-title">{{ g.label }}</span>
      <span class="card-tag">{{ g.items.length ? `${g.items.length} pantallas` : 'Abrir módulo' }}</span>
    </RouterLink>
  </div>
</template>
