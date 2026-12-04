<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { GROUPS } from './keys';
import { getManifest, loadMfe } from './mfe-loader';

// Abre el micro de la URL (/:mfe/<pantalla>) si el usuario tiene permiso. La pantalla llega al micro en el atributo "path".
defineProps<{ name?: string }>();
const route = useRoute();
const groups = inject(GROUPS)!;
const box = ref<HTMLElement>();
const loading = ref(true);
const error = ref<string>();
const mfe = computed(() => String(route.params.mfe ?? ''));
const sub = computed(() => {
  const s = route.params.sub;
  return (Array.isArray(s) ? s : s ? [s] : []).join('/');
});
const allowed = computed(() => (groups.value === null ? undefined : groups.value.some((g) => g.name === mfe.value)));
let token = 0;

watch(
  () => [mfe.value, allowed.value, box.value] as const,
  async ([name, ok, host]) => {
    const mine = ++token;
    error.value = undefined;
    host?.replaceChildren();
    if (!host || ok !== true) return;
    loading.value = true;
    try {
      const entry = (await getManifest())[name];
      if (!entry) throw new Error(`El micro «${name}» no existe en mfes.json`);
      await loadMfe(entry);
      if (mine !== token) return;
      const el = document.createElement(entry.tag);
      el.setAttribute('path', sub.value);
      host.replaceChildren(el);
    } catch (e) {
      if (mine === token) error.value = (e as Error).message;
    } finally {
      if (mine === token) loading.value = false;
    }
  },
  { immediate: true, flush: 'post' },
);

// Cambiar de pantalla dentro del mismo micro no lo vuelve a montar
watch(sub, (s) => box.value?.firstElementChild?.setAttribute('path', s), { flush: 'post' });

onBeforeUnmount(() => {
  token++;
  box.value?.replaceChildren();
});
</script>

<template>
  <p v-if="allowed === false" class="alert" role="alert">No tienes acceso al módulo «{{ mfe }}» o no existe.</p>
  <template v-else>
    <p v-if="loading || allowed === undefined" class="loading" role="status">Cargando…</p>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
  </template>
  <div ref="box"></div>
</template>
