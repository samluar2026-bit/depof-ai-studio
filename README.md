# Depof AI Studio

Quiero hacer Depof AI y sus funciones serán un MCP mío de depof. Copia el diseño del repositorio depof (detalles abajo) para la IA. Solo pide nombre para entrar, como en depof, pero no inicio de sesión. Pon un modelo que sea barato y admita MCP (llamadas a herramientas). Después te pasaré el enlace del MCP, así que deja preparado dónde ponerlo (yo te lo daré luego).

Añade historial de chats. Será un agente autónomo: da respuestas con animaciones naturales y burbujas, todo negro. Abajo de las respuestas salen botones de like y dislike, cada uno con su propio icono.

Cómo funciona el agente autónomo: primero da su respuesta, después se conecta a depof por su MCP y muestra las funciones que usa, pero él decide el nombre que muestra de cada función, con animación y un glow transparente que casi no se nota, mientras va por su función. Ejemplo: en su función puede poner de nombre "Listando los proyectos" (y cuando termina da su respuesta). Tono como una persona de un departamento y un poco natural, algo así: "Bueno, voy a crear tu web, primero listo los proyectos". Listar los proyectos será lo primero. Sirve para charlar y para hacer webs en depof, conectándose con su MCP a sus funciones.

Cuando pasa enlaces de webs creadas, por ejemplo dice "Ya hice tu web, aquí está depof.lovable.app", el enlace sale gris y hay una barra abajo de enlaces; al tocarlo se abre una pestaña nueva con el enlace pasado (en Google/el navegador). Cuando termine sus funciones, se borran todas las funciones que hizo y sus respuestas anteriores (de ese turno), y se pone con animación natural la respuesta final. Él decide cuándo termina y qué hacer.

Diseño de referencia del repositorio depof (https://depof.lovable.app):
- Logo: texto "depof" en fuente mono negrita, color primario; la "d" lleva un gorrito de Navidad en SVG:
```
<span className="inline-flex items-center font-mono font-bold"><span className="christmas-d relative inline-block">d<svg className="christmas-hat" viewBox="0 0 34 25"><path d="M5.2 16.2C7.1 8.8 12.7 3.5 21.5 2.5c1.2 5.2 3.9 9.1 8.5 11.8l-2.2 4.2H7.2z" fill="#D93636" stroke="#A91F2B" strokeWidth=".8" strokeLinejoin="round"/><path d="M21.5 2.5c1.2 5.2 3.9 9.1 8.5 11.8l-4.2.9c-3.5-2.4-6.1-6.3-7.1-11.9z" fill="#F05A4A" opacity=".72"/><path d="M5.2 16.2c5.8-2.1 15.4-2.4 24.8-1.9l-2.2 4.2H7.2z" fill="#F7F4EC" stroke="#D8D2C7" strokeWidth=".8"/><path d="M7.2 18.3c5.8-1.6 14.9-1.8 21.8-1.2l-1.2 1.4H7.8z" fill="#FFFFFF" opacity=".8"/><circle cx="30.2" cy="14.1" r="3" fill="#FFFDF7" stroke="#D8D2C7" strokeWidth=".8"/></svg></span><span>epof</span></span>
/* .christmas-hat { position:absolute; z-index:2; width:.9em; height:.68em; left:-.055em; top:-.29em; } */
```
- Colores (:root, Tailwind v4 oklch): background oklch(0.17 0.02 260); foreground oklch(0.95 0.01 260); card/popover oklch(0.2 0.02 260); primary oklch(0.82 0.17 150) (verde) con primary-foreground oklch(0.18 0.03 150); secondary oklch(0.26 0.02 260); muted oklch(0.24 0.02 260); muted-foreground oklch(0.68 0.02 260); accent oklch(0.3 0.06 150); border oklch(0.3 0.02 260); input oklch(0.22 0.02 260); ring igual al primary; radius 0.5rem.
- Pantalla de entrada: centrada, tarjeta "max-w-sm rounded-xl border bg-card p-8" con el logo grande (text-4xl, primary), texto "Escribe tu nombre para entrar.", input "Tu nombre" y botón verde "Entrar".
- Cabecera: borde inferior, logo a la izquierda, a la derecha avatar + "Hola, {nombre}".
- Panel de Depof AI original: título "Depof AI", mensaje inicial "Soy Depof AI. Cuéntame qué quieres crear o mejorar en tu espacio.", indicador de escritura con tres puntitos que rebotan, caja de texto "Escribe qué quieres crear o editar..." y botón "Enviar"; respuestas en markdown con bloques de código y tablas en bordes redondeados.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/baf4f55d-d774-45fe-a5d4-e0b4ae34728e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
