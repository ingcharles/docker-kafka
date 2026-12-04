import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import Home from './Home.vue';
import MfeHost from './MfeHost.vue';
import { initTheme } from './theme';
import './styles.css';

initTheme();

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/:mfe/:sub(.*)*', component: MfeHost }, // /orders/listado → mfe="orders", sub=["listado"]
  ],
});

createApp(App).use(router).mount('#app');
