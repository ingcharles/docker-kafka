<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { navigate, onBreadcrumbRoot, setBreadcrumb, userName } from './shell';

defineProps<{ path: string }>();

const count = ref(0);
const detail = ref<number | null>(null);
const user = ref<string | null>(null);

function open() {
  detail.value = count.value;
  setBreadcrumb([{ label: `Detalle #${count.value}` }]); // añade un nivel a las migas de pan del shell
}
function back() {
  detail.value = null;
  setBreadcrumb([]);
}
const off = onBreadcrumbRoot(back); // el usuario pulsó la miga de la pantalla
onBeforeUnmount(off);
onMounted(() => userName().then((n) => (user.value = n)));
</script>

<template>
  <section class="mfe-__NAME__">
    <h2>Micro «__NAME__» (Vue)</h2>
    <p>
      Pantalla: <strong>{{ path || 'inicio' }}</strong> · Usuario: <strong>{{ user ?? 'sin sesión (modo solo)' }}</strong>
    </p>
    <p v-if="detail !== null">Estás viendo el detalle #{{ detail }}.</p>
    <div class="actions">
      <button @click="count++">Clicks: {{ count }}</button>
      <button v-if="detail === null" class="secondary" @click="open">Ver detalle</button>
      <button v-else class="secondary" @click="back">Volver</button>
      <button class="secondary" @click="navigate('nuevo')">Ir a «nuevo»</button>
    </div>
  </section>
</template>
