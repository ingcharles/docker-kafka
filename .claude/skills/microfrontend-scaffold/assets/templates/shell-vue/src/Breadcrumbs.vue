<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { onCrumbs, requestRoot, type Crumb } from './crumbs';
import { GROUPS } from './keys';

interface Item { label: string; to?: string; href?: string; root?: boolean }

// Inicio › Módulo › Pantalla (del menú) › niveles extra que añada el micro
const route = useRoute();
const groups = inject(GROUPS)!;
const parts = computed(() => route.path.split('/').filter(Boolean));
const mfe = computed(() => parts.value[0] ?? '');
const sub = computed(() => parts.value.slice(1).join('/'));
const extra = ref<{ mfe: string; items: Crumb[] }>({ mfe: '', items: [] });

watch(() => `${mfe.value}/${sub.value}`, () => (extra.value = { mfe: '', items: [] }), { flush: 'sync' }); // al cambiar de pantalla se reinician
const off = onCrumbs((name, items) => (extra.value = { mfe: name, items }));
onBeforeUnmount(off);

const items = computed<Item[]>(() => {
  const g = groups.value?.find((x) => x.name === mfe.value);
  if (!g) return [];
  const screen = g.items.find((i) => i.path === sub.value);
  const levels: Item[] = [{ label: 'Inicio', to: '/' }, { label: g.label, to: `/${g.name}` }];
  if (screen) levels.push({ label: screen.label, to: `/${g.name}/${screen.path}` });
  levels[levels.length - 1].root = true; // último nivel que conoce el shell
  const extras = extra.value.mfe === mfe.value ? extra.value.items : [];
  return [...levels, ...extras.map((c) => ({ label: c.label, href: c.href }))];
});

function goRoot() {
  requestRoot(mfe.value);
  extra.value = { mfe: '', items: [] };
}
</script>

<template>
  <nav v-if="items.length" class="breadcrumb" aria-label="Migas de pan">
    <ol>
      <li v-for="(c, i) in items" :key="i" :class="{ 'crumb-mid': i > 0 && i < items.length - 1 }">
        <span v-if="i === items.length - 1" aria-current="page">{{ c.label }}</span>
        <RouterLink v-else-if="c.to" :to="c.to" @click="c.root && goRoot()">{{ c.label }}</RouterLink>
        <a v-else-if="c.href" :href="c.href">{{ c.label }}</a>
        <span v-else>{{ c.label }}</span>
      </li>
    </ol>
  </nav>
</template>
