<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Breadcrumbs from './Breadcrumbs.vue';
import { startBridge } from './bridge';
import { GROUPS } from './keys';
import { loadMenu, type MenuGroup } from './menu';
import { getManifest } from './mfe-loader';
import { getConfig, getToken, logout, watchExpiry, type Session } from './session';
import { currentTheme, toggleTheme, type Theme } from './theme';

const props = defineProps<{ session: Session }>();
const emit = defineEmits<{ logout: [] }>();
const route = useRoute();
const router = useRouter();

const groups = ref<MenuGroup[] | null>(null);
provide(GROUPS, groups);
const menuError = ref<string>();
const open = ref(false); // menú deslizable en móvil
const expanded = ref(new Set<string>()); // módulos desplegados
const theme = ref<Theme>(currentTheme());
const current = computed(() => String(route.params.mfe ?? ''));

function signOut() {
  logout();
  emit('logout');
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false;
}
function toggle(name: string) {
  if (!expanded.value.delete(name)) expanded.value.add(name);
}

// El módulo abierto se despliega solo
watch(current, (c) => { if (c) expanded.value.add(c); }, { immediate: true });

let stopBridge = () => {};
let stopExpiry = () => {};
onMounted(async () => {
  // Puente con los micros (token, navegación, 401) y cierre de sesión al vencer el token
  stopBridge = startBridge({
    getToken,
    navigate: (mfe, path) => router.push(`/${mfe}${path ? `/${path}` : ''}`),
    unauthorized: signOut,
  });
  stopExpiry = watchExpiry(signOut);
  window.addEventListener('keydown', onKey);
  try {
    // Menú = módulos permitidos + submenú de cada micro
    const g = await loadMenu(await getManifest(), props.session.permissions);
    groups.value = g;
    // landing: "first" → al entrar abre la primera pantalla permitida
    if (router.currentRoute.value.path === '/' && g[0] && (await getConfig()).landing === 'first')
      router.replace(`/${g[0].name}${g[0].items[0] ? `/${g[0].items[0].path}` : ''}`);
  } catch (e) {
    menuError.value = (e as Error).message;
  }
});
onBeforeUnmount(() => {
  stopBridge();
  stopExpiry();
  window.removeEventListener('keydown', onKey);
});
</script>

<template>
  <div class="app" :class="{ 'nav-open': open }">
    <header class="topbar">
      <button
        class="icon-btn menu-btn"
        type="button"
        :aria-label="open ? 'Cerrar menú' : 'Abrir menú'"
        :aria-expanded="open"
        aria-controls="sidebar"
        @click="open = !open"
      >
        <span class="bars" aria-hidden="true"></span>
      </button>
      <RouterLink to="/" class="brand" @click="open = false">
        <span class="brand-mark" aria-hidden="true">__INITIAL__</span>
        <span class="brand-name">__PROJECT__</span>
      </RouterLink>
      <div class="user">
        <span class="avatar" aria-hidden="true">{{ session.user.name.charAt(0).toUpperCase() }}</span>
        <span class="user-name">{{ session.user.name }}</span>
      </div>
      <button
        class="icon-btn theme-btn"
        type="button"
        :aria-label="theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'"
        @click="theme = toggleTheme()"
      >
        <span class="theme-icon" aria-hidden="true"></span>
      </button>
      <button class="btn-ghost logout-btn" type="button" @click="signOut">Salir</button>
    </header>

    <div class="scrim" aria-hidden="true" @click="open = false"></div>

    <aside id="sidebar" class="sidebar" aria-label="Módulos">
      <p class="nav-title">Módulos</p>
      <nav>
        <p v-if="groups === null && !menuError" class="menu-note loading" role="status">Cargando menú…</p>
        <p v-if="menuError" class="alert" role="alert">{{ menuError }}</p>
        <p v-if="groups && groups.length === 0" class="menu-note">No tienes módulos asignados.</p>
        <template v-for="g in groups ?? []" :key="g.name">
          <RouterLink v-if="g.items.length === 0" :to="`/${g.name}`" class="nav-link" @click="open = false">
            <span class="dot" aria-hidden="true"></span>
            {{ g.label }}
          </RouterLink>
          <div v-else class="nav-group" :class="{ open: expanded.has(g.name) }">
            <button
              type="button"
              class="nav-link nav-group-btn"
              :class="{ 'active-group': current === g.name }"
              :aria-expanded="expanded.has(g.name)"
              :aria-controls="`grp-${g.name}`"
              @click="toggle(g.name)"
            >
              <span class="dot" aria-hidden="true"></span>
              {{ g.label }}
              <span class="chev" aria-hidden="true"></span>
            </button>
            <ul :id="`grp-${g.name}`" class="nav-sub" :hidden="!expanded.has(g.name)">
              <li v-for="i in g.items" :key="i.path">
                <RouterLink :to="`/${g.name}/${i.path}`" class="nav-link nav-sub-link" @click="open = false">
                  {{ i.label }}
                </RouterLink>
              </li>
            </ul>
          </div>
        </template>
      </nav>
    </aside>

    <main class="content">
      <Breadcrumbs />
      <div class="surface">
        <RouterView v-slot="{ Component }">
          <component :is="Component" :name="session.user.name" />
        </RouterView>
      </div>
    </main>
  </div>
</template>
