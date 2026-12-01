# Guía de contenido: Izumo's Revenge

Esta guía explica cómo añadir contenido al juego (diálogos, fondos, personajes, objetos, misiones, música) **sin tocar código TypeScript**. Al final hay una sección para quien programe y quiera añadir mecánicas nuevas.

> **Regla de oro:** el contenido vive en `src/content/` (texto y configuración) y en `public/` (imágenes y audio). Si estás escribiendo historia y te encuentras editando algo en `src/core/` o `src/game/`, para y pregunta.

---

## Índice

1. [Arrancar el juego](#1-arrancar-el-juego)
2. [Dónde va cada cosa](#2-dónde-va-cada-cosa)
3. [Convenciones obligatorias](#3-convenciones-obligatorias)
4. [Imágenes](#4-imágenes)
5. [Personajes](#5-personajes)
6. [Diálogos (scripts `.narrat`)](#6-diálogos-scripts-narrat)
7. [Escenas y hotspots (point & click)](#7-escenas-y-hotspots-point--click)
8. [Objetos e inventario](#8-objetos-e-inventario)
9. [Misiones](#9-misiones)
10. [Música y efectos de sonido](#10-música-y-efectos-de-sonido)
11. [Actos y días](#11-actos-y-días)
12. [Probar y resolver errores](#12-probar-y-resolver-errores)
13. [Para programadores](#13-para-programadores)

---

## 1. Arrancar el juego

```bash
pnpm install     # solo la primera vez (o npm install)
pnpm start       # abre el juego en el navegador con recarga automática
```

- Los cambios en archivos `.narrat` se aplican al momento.
- Los cambios en archivos `.yaml` **recargan la página entera** solos: la partida vuelve al menú principal.
- Antes de subir cambios, ejecuta `pnpm run type-check`. Si falla, no subas.

---

## 2. Dónde va cada cosa

```
src/content/
├── index.ts                  ← lista de módulos registrados (los tres actos)
├── global/                   ← configuración general (título, fuentes, idiomas, menú...)
│   ├── config/*.yaml
│   └── scripts/main.narrat   ← punto de entrada: decide qué acto va primero
├── characters/               ← el reparto: un .yaml por personaje
│   ├── characters.yaml       ← narrador y jugador
│   ├── izumo.yaml
│   └── index.ts              ← registrar aquí cada personaje nuevo
└── acts/                     ← un acto por día (la historia dura 3 días)
    ├── _template/            ← plantilla de ejemplo (NO está registrada)
    ├── act1-day1/            ← Acto I = Día 1 (una carpeta autocontenida)
    │   ├── index.ts          ← qué scripts y qué yaml forman el acto
    │   ├── config/
    │   │   ├── screens.yaml  ← escenas (fondo + hotspots)
    │   │   ├── buttons.yaml  ← hotspots clicables
    │   │   ├── items.yaml    ← objetos del acto
    │   │   ├── quests.yaml   ← misiones del acto
    │   │   ├── map.yaml      ← zonas del mapa del mundo de este acto
    │   │   ├── puzzles.yaml  ← puzzles de este acto
    │   │   └── audio.yaml    ← música y sonidos del acto
    │   └── scripts/
    │       ├── intro.narrat  ← act1_start: start_act 1
    │       ├── room.narrat
    │       └── map.narrat    ← etiquetas de llegada desde el mapa
    ├── act2-day2/            ← Acto II = Día 2 (misma estructura)
    └── act3-day3/            ← Acto III = Día 3 (misma estructura)

public/                       ← archivos que el juego carga tal cual
├── img/backgrounds/actN/     ← fondos de escena
├── img/characters/<id>/      ← retratos por personaje y pose
├── img/items/actN/           ← iconos de objetos
└── audio/music/  audio/sfx/  ← música y efectos
```

| Quiero... | Edito |
|---|---|
| Escribir o cambiar diálogo | `acts/actN-dayN/scripts/*.narrat` |
| Añadir un fondo / escena | imagen en `public/img/backgrounds/actN/` + `config/screens.yaml` |
| Hacer clicable una zona | `config/buttons.yaml` + la escena en `screens.yaml` |
| Añadir un personaje | `characters/<id>.yaml` + `characters/index.ts` + retratos en `public/img/characters/<id>/` |
| Añadir un objeto | `config/items.yaml` + icono en `public/img/items/actN/` |
| Añadir una misión | `config/quests.yaml` |
| Añadir un puzzle | `config/puzzles.yaml` del acto + `solve_puzzle` en el script (ver [7.7](#77-puzzles)) |
| Añadir una zona al mapa | `config/map.yaml` del acto + `unlock_zone` en el script (ver [7.6](#76-mapa-del-mundo)) |
| Añadir música | archivo en `public/audio/` + `config/audio.yaml` |
| Cambiar el título del juego o la velocidad del texto | `global/config/common.yaml` |

---

## 3. Convenciones obligatorias

Todos los identificadores (escenas, hotspots, objetos, misiones, etiquetas de diálogo) son **globales en todo el juego**. Para que dos actos nunca choquen:

| Regla | Ejemplo correcto | Incorrecto |
|---|---|---|
| Prefijo del acto en todo ID | `act2_harbour`, `act2_old_map` | `harbour`, `map` |
| `snake_case`, sin espacios, sin tildes ni ñ | `act2_fisherman_talk` | `act2 Pescador-Charla` |
| Hotspots: `<escena>_<cosa>` | `act2_harbour_boat` | `boat1` |
| Etiquetas de hotspot: `actN_hotspot_<cosa>` | `act2_hotspot_boat` | `click_boat` |
| Personajes: sin prefijo (son de todo el juego) | `izumo`, `kenji` | `act1_izumo` |
| Archivos de imagen y audio: minúsculas | `harbour_night.webp` | `Harbour Night.PNG` |

Si dos archivos definen el mismo ID, el juego **no arranca** y la consola muestra exactamente qué ID está repetido y en qué dos archivos (ver [sección 12](#12-probar-y-resolver-errores)).

---

## 4. Imágenes

| Tipo | Carpeta | Tamaño recomendado | Formato |
|---|---|---|---|
| Fondo de escena | `public/img/backgrounds/actN/` | **1280 × 720** exactos | `.webp` (o `.png`/`.jpg`) |
| Retrato de personaje | `public/img/characters/<id>/` | cuadrado, 256 × 256 o más | `.webp`/`.png` con transparencia |
| Icono de objeto | `public/img/items/actN/` | cuadrado, 128 × 128 | `.webp`/`.png` con transparencia |

**Cómo se escriben las rutas en los `.yaml`:** siempre relativas a `public/` y **sin** escribir `public/`:

```yaml
background: img/backgrounds/act2/harbour.webp   # ✔
background: public/img/backgrounds/act2/harbour.webp   # ✘
```

Los archivos `.svg` que hay ahora en `public/img/` son **marcadores de posición**: sustitúyelos por el arte final y actualiza la extensión en el `.yaml` correspondiente.

> Los hotspots se colocan con coordenadas en píxeles **del fondo de 1280 × 720**. Si un fondo tiene otro tamaño, las zonas clicables no coincidirán con el dibujo.

### 4.1 Dirección de arte: ukiyo-e

Todo el juego imita una **estampa japonesa en madera** (ukiyo-e). Para que el arte nuevo encaje con la interfaz:

| Rasgo | Cómo aplicarlo |
|---|---|
| Color plano | Sin sombreados realistas; cada zona, un color liso. |
| Contorno de tinta | Línea oscura (*sumi*) de grosor constante alrededor de cada forma. |
| *Bokashi* | El único degradado permitido: suave, de arriba abajo, típicamente en cielos (azul → papel). |
| *Kasumi* | Bandas horizontales de bruma color papel/ocre para separar planos. |
| Papel | Fondos con tono crema y algo de grano, nunca blanco puro. |
| Retratos | Estilo *bijin-ga*: rostro claro, ojos y cejas de trazo fino, pelo negro plano. |

Paleta oficial (son las mismas variables que usa la interfaz, en [src/css/main.css](../src/css/main.css)):

| Nombre | Color | Uso |
|---|---|---|
| *Washi* (papel) | `#efe4cc` / `#e2d2ae` | fondos, papel, cajas de diálogo |
| *Sumi* (tinta) | `#221c18` | contornos y texto |
| *Bero-ai* (azul de Prusia) | `#23436c` / `#4f6f99` | cielo, agua, kimonos |
| *Shu* (bermellón) | `#b8382a` | sol, sellos, acentos, elementos interactivos |
| *Kincha* (ocre) | `#b8862b` | metal, madera clara, detalles |
| *Matsuba* (verde pino) | `#4d6b4a` | vegetación |

Tipografías de la interfaz: **Zen Antique** (títulos, nombres y botones; inspirada en las imprentas de la era Meiji) y **Shippori Mincho** (texto), ambas con licencia OFL en `public/fonts/`. Para cambiar el aspecto de todo el juego basta con modificar los colores del bloque *Palette* de `main.css`.

> El bermellón está reservado para lo **interactivo** (esquinas y sello de los hotspots, decisiones, nombres). Evita usarlo en zonas grandes del fondo para que el jugador no confunda decorado con objetos clicables.

---

## 5. Personajes

### 5.1 Crear un personaje

1. Guarda los retratos en `public/img/characters/kenji/` (una imagen por pose: `idle.webp`, `angry.webp`...).
2. Crea `src/content/characters/kenji.yaml`:

   ```yaml
   characters:
     kenji:
       name: Kenji
       style:
         color: '#5aa0e0'      # color del nombre en el diálogo
       sprites:
         idle: kenji/idle.webp     # ruta relativa a img/characters/
         angry: kenji/angry.webp
   ```

3. Regístralo en `src/content/characters/index.ts`:

   ```ts
   import izumo from "./izumo.yaml";
   import kenji from "./kenji.yaml";   // ← nueva línea

   // ...
   characters: [characters, izumo, kenji],   // ← añadido a la lista
   ```

### 5.2 Mostrar a un personaje en la escena (cuerpo entero o busto)

Los retratos de `talk` son la cara pequeña junto al diálogo. Para que un personaje aparezca **de pie en la escena**, declara sus figuras (PNG o WEBP con fondo transparente) en `src/content/characters/stage.yaml`:

```yaml
imagesPath: img/characters/
figures:
  itakura:
    abanico: itakura/cuerpo/abanico.png          # cuerpo entero
    principal: itakura/busto/principal.png       # busto
    senalando: { image: itakura/busto/senalando.png, height: 0.7 }
```

Y úsalas en el script, **después** del `set_screen` de la habitación:

```narrat
  set_screen act2_samurai_room
  show_character itakura abanico right      // aparece con un fundido (left, center o right)
  talk itakura desden "Itakura. Remember the name."
  show_character itakura principal center   // cambia de pose (o de sitio)
  show_character itakura brazos_cruzados right act2_hotspot_itakura   // y al hacer clic en él...
  hide_character itakura                    // se va de la habitación
  hide_characters                           // se van todos los de esta habitación
```

**Cada personaje se queda en la habitación donde aparece** hasta que uses `hide_character`:

- Si el jugador se va a otra escena, el personaje deja de verse. Cuando vuelve, sigue allí, en la misma pose y el mismo sitio. No hace falta volver a escribir `show_character` en la etiqueta de llegada.
- Un personaje solo puede estar en una habitación a la vez: si lo muestras en otra, se muda.
- Si añades una etiqueta al final (`... right act2_hotspot_itakura`), el jugador puede **hacer clic en él** como en un hotspot: se ilumina en bermellón al pasar el ratón y se ejecuta esa etiqueta. Igual que los hotspots, no responde mientras hay un diálogo en curso.

```narrat
act2_hotspot_itakura:
  choice:
    talk itakura receloso "Still here?"
    "Who are you, really?":
      talk itakura pensativo "Someone who remembers your family name."
    "Nothing.":
      talk itakura ojos_cerrados "Then don't waste my time."
```

Más detalles:

- Cada figura se escala sola para caber en la escena y se apoya en el borde de abajo. La parte inferior queda detrás del cuadro de diálogo, como en una novela visual.
- Si una imagen es baja (un busto cortado a la altura del pecho, por ejemplo) quedaría escondida tras el diálogo. Indica su altura con `height`, como parte de la altura de la escena (`0.7` = 70 %).
- Los retratos pueden tener cualquier forma: se recortan solos al cuadro, centrados en la cara.
- **Partidas guardadas:** Narrat guarda desde el último `jump` del guion. Al cargar, se repite esa etiqueta desde el principio y los clics en hotspots o personajes no cuentan como `jump`. Por eso, al terminar una escena larga, salta a una etiqueta nueva (`jump act2_free_roam`) en lugar de seguir en la misma. Así, al cargar no se repite toda la escena y los personajes siguen en su sitio.

Itakura ya está montado así. Puedes verlo al empezar el Acto 2 (escena de prueba en `act2-day2/scripts/start.narrat`): al terminar la conversación se queda en su habitación, y desde el mapa puedes irte y volver.

### 5.3 Personajes especiales

- `game`: el **narrador**. Cualquier línea de texto suelta la dice él.
- `player`: el jugador. Es quien "dice" las opciones elegidas en un menú de decisiones.

---

## 6. Diálogos (scripts `.narrat`)

Los diálogos se escriben en archivos `.narrat`. Es un lenguaje muy sencillo basado en **sangría** (como Python).

### 6.1 Reglas de formato

- Sangría de **2 espacios** siempre (nunca tabuladores).
- Cada bloque empieza con una **etiqueta** (`label`) terminada en `:` sin sangría.
- Los comentarios empiezan con `//`. ⚠️ Todo lo que vaya después de `//` en una línea se ignora, **incluso dentro de un texto**: no escribas URLs (`https://...`) en un diálogo.
- No termines una línea de comentario con `:`.

### 6.2 Lo básico

```narrat
act2_start:
  "Texto del narrador. Sale sin nombre."
  talk izumo idle "Esto lo dice Izumo con la pose idle."
  think izumo idle "Esto lo piensa Izumo (no lo dice en voz alta)."
  talk kenji angry "¡Y esto Kenji enfadado!"
```

Formato: `talk <personaje> <pose> "texto"`. La pose debe existir en el `.yaml` del personaje.

El cuadro funciona como una **viñeta**: muestra solo la línea actual, centrada y con el nombre de quien habla encima. Cada línea nueva sustituye a la anterior, así que escribe frases que se entiendan solas y evita párrafos largos (caben unas 2–3 líneas). El jugador puede releer lo anterior con el botón **History**.

### 6.3 Decisiones

```narrat
act2_fisherman:
  choice:
    talk kenji idle "¿Me ayudarás o no?"      // la pregunta (opcional)
    "Te ayudaré":
      set data.act2_helped_kenji true
      talk kenji idle "Gracias."
    "Ahora no":
      talk kenji angry "Como quieras."
    "Darle el mapa" if (has_item? act2_old_map 1):   // solo aparece si se cumple
      remove_item act2_old_map 1
      jump act2_map_given
```

### 6.4 Variables y condiciones

Las variables de historia se guardan en `data.` y se leen con `$data.`. Se guardan automáticamente con la partida.

```narrat
  set data.act2_coins 3            // asignar
  add data.act2_coins 2            // sumar
  set data.act2_helped_kenji true

  if $data.act2_helped_kenji:
    talk kenji idle "Amigo mío."
  else:
    talk kenji idle "¿Tú otra vez?"

  if (>= $data.act2_coins 5):
    "Tienes suficiente dinero."
```

Operadores disponibles (siempre entre paréntesis y delante): `==` `!=` `>` `<` `>=` `<=` `!` `&&` `||`.
Ejemplo: `if (&& $data.act2_helped_kenji (has_item? act2_old_map 1)):`

Prefija también las variables con el acto (`data.act2_...`) para no pisar las de otro acto.

### 6.5 Saltar entre etiquetas

| Comando | Qué hace |
|---|---|
| `jump act2_end` | Va a esa etiqueta y **no vuelve**. |
| `run act2_common_reaction` | Ejecuta esa etiqueta y **vuelve** a la línea siguiente (como una subrutina). |

### 6.6 Otros comandos útiles

```narrat
  wait 1000                        // pausa de 1 segundo
  clear_dialog                     // limpia el cuadro (ya se hace solo en cada línea)
  notify "Has aprendido algo"      // aviso emergente
  set_screen act2_harbour          // cambia de escena (ver sección 7)
```

### 6.7 Tooltips (palabras con explicación)

Define la palabra en `src/content/global/config/tooltips.yaml`:

```yaml
tooltips:
  - keywords: [kami]
    title: Kami
    description: Espíritu o divinidad del sintoísmo.
```

Y úsala en un diálogo así: `"Dicen que aquí vive un @t{kami}@."`

### 6.8 Minijuego: Konpira Fune Fune

Juego tradicional de los banquetes con geishas. Dos jugadores se turnan al ritmo de la canción, cada vez más rápido, y pierde quien se equivoca de mano o pierde el compás. Se lanza desde cualquier script y devuelve si el jugador ha ganado:

```narrat
act2_play_konpira:
  if (konpira_fune normal):
    set data.act2_konpira_won true
    talk izumo idle "He ganado."
  else:
    talk izumo idle "Otra vez será."
```

- **Dificultad:** `easy`, `normal` (si no se indica ninguna) o `hard`. Una partida bien jugada dura unos 20–30 s en cualquiera de ellas.
- **Reintentos:** el juego no los gestiona. Decide en el script si el jugador puede volver a intentarlo. En `act1-day1/scripts/room.narrat` hay un ejemplo.
- **Textos:** reglas, botones y letra de la canción están en `src/game/konpira/konpiraTexts.ts`.
- **Arte:** `public/img/minigames/konpira/` (`palm.svg`, `fist.svg`, `cup.svg`, `tray.svg`). Las manos deben tener la muñeca abajo y centrada, porque la manga se dibuja ahí. El rival usa las mismas imágenes giradas.
- **Ritmo:** velocidad y errores del rival de cada dificultad se ajustan en `src/game/konpira/KonpiraDifficulty.ts`.

### 6.9 Flashbacks (recuerdos)

Izumo cuenta la historia en el teatro, y los recuerdos son la parte jugable. Para entrar en un recuerdo y salir de él hay una transición de **nubes al estilo ukiyo-e**: dos bancos de nubes de papel se cierran desde los lados, tapan la escena y se vuelven a abrir mostrando la siguiente.

```narrat
  talk okuni idle "Let me tell you what really happened that night."
  start_flashback act1_room          // las nubes se cierran, la escena cambia detrás y se abren
  "The room was dark. Someone had locked the door from outside."
  // ...aquí va la parte jugable: hotspots, puzzles, mapa...
  end_flashback theatre_stage        // las nubes otra vez, de vuelta al teatro
  talk okuni idle "And that is the part nobody tells."
```

- La escena después de `start_flashback` y `end_flashback` es opcional. Si la pones, el cambio ocurre mientras las nubes tapan la pantalla y no se ve el corte.
- Los personajes que están en una habitación (sección 5.2) desaparecen solos al irse a otra escena y vuelven al regresar.

Hay un ejemplo en la escena de prueba del Acto 2 (`act2-day2/scripts/start.narrat`), cuando Itakura menciona la huida del día anterior.

### 6.10 Diálogos desde el Excel

Las conversaciones se escriben en `Izumos_Vengeance_Dialegs.xlsm` y el juego las genera con un comando:

```bash
npm run dialogs
```

Crea un archivo por acto, `acts/actN-dayN/scripts/dialogs.generated.narrat`. **No se editan a mano**: se cambia el Excel y se vuelve a ejecutar el comando. Antes de escribir nada lo comprueba todo; si algo está mal, no genera nada y lista cada problema con su hoja y su fila.

**Columnas** (da igual el orden y si llevan acento o no):

| Hoja | Columna | Qué poner |
|---|---|---|
| PERSONATGES | `Personatge_ID`, `Nom al joc` | El ID del Excel y el del juego (`OKUNI` → `izumo`, `DAIMYO` → `itakura`…). Mientras no exista la columna, se usa esa misma equivalencia. |
| CONVERSES | `Conversa_ID`, `Nom`, `Acte` | `Acte` es obligatorio: 1, 2 o 3. |
| | `Escena` (opcional) | ID de la escena donde ocurre; si se pone, la conversación empieza cambiando a ella. |
| | `Start_ID` (opcional) | Primera frase; si está vacío, la primera fila de la conversación. |
| DIALOGS | `Dialegs_ID`, `Conversa_ID`, `Personatge_ID`, `Text` | Cada frase con **el ID de su conversación**. Las filas sin texto ni personaje se ignoran. |
| | `Expressió` | El retrato (nombre del archivo de `retratos`, sin `.png`). Vacío = cara normal. |
| | `Tipus` | `diu` (vacío = diu), `pensa` (pensamiento, en cursiva azul) o `narrador` (sin personaje). |
| | `Següent` | Vacío = la frase de abajo. Un ID (`D010`) = salta a esa frase. `FI` = termina. |
| | `Accions` | Comandos del juego al llegar a esa frase, separados por `;`: `add_item act2_sake 1; unlock_zone act2_alley`. |
| DECISIONS | `Choice_ID`, `Dialog_ID`, `Text`, `Next_ID` | La frase `Dialog_ID` se convierte en la pregunta. `Next_ID` vacío = sigue tras la pregunta; `FI` = termina. |
| | `Condició` (opcional) | La opción solo aparece si se cumple: `has_item? act2_sake 1`, `$data.tora_confia`. |
| | `Accions` (opcional) | Qué pasa al elegirla: `set data.tora_confia true`. |

**Lanzar una conversación** desde el juego: su etiqueta es `act<acto>_<conversa>` en minúsculas.

```narrat
  show_character torakichi sake_hombro left act2_c001   // al hacer clic en Torakichi
```

o como `action` de un hotspot en `buttons.yaml`. Al terminar queda marcada: `if $data.act2_c001_done:`.

- Las comillas `"` del texto se convierten en comillas tipográficas (“ ”) y los saltos de línea en espacios.
- El texto no puede contener `//` (el juego lo lee como comentario).
- Comprobar el conversor: `npm run test:dialogs`.

---

## 7. Escenas y hotspots (point & click)

Una **escena** (`screen`) es un fondo más las zonas clicables (**hotspots**) que tiene encima.

### 7.1 Crear la escena

`config/screens.yaml`:

```yaml
screens:
  act2_harbour:
    background: img/backgrounds/act2/harbour.webp
    buttons:
      - act2_harbour_boat
      - act2_harbour_fisherman
```

### 7.2 Crear los hotspots

`config/buttons.yaml`:

```yaml
buttons:
  act2_harbour_boat:
    enabled: true
    text: Barca                    # etiqueta que aparece al pasar el ratón
    cssClass: hotspot              # esquinas bermellón + sello que late; al pasar el ratón, borde y nombre
    position: { left: 120, top: 400, width: 300, height: 180 }
    action: act2_hotspot_boat      # etiqueta .narrat que se ejecuta al hacer clic
```

> Con `cssClass: hotspot` el jugador ve siempre **cuatro esquinas bermellón** que enmarcan la zona y un **sello rojo que late** en el centro, así distingue lo clicable del decorado sin ir buscando con el ratón. Ajusta el rectángulo al objeto (sin márgenes de más) para que las esquinas lo enmarquen bien, y evita que el centro caiga sobre un detalle importante del dibujo, porque ahí se pinta el sello.

**Cómo sacar las coordenadas:** abre el fondo (1280 × 720) en cualquier editor de imagen, pon el cursor en la esquina superior izquierda del objeto (`left`, `top`) y mide su ancho y alto (`width`, `height`).

Si quieres un hotspot con imagen propia (por ejemplo un objeto que desaparece al cogerlo), añade `background: img/...` al botón.

### 7.3 El bucle de exploración

Este es el patrón de toda escena explorable:

```narrat
act2_harbour_enter:
  set_screen act2_harbour
  if (visited? act2_harbour):
    talk izumo idle "El puerto otra vez."
  else:
    talk izumo idle "Así que este es el puerto..."
  mark_visited act2_harbour
  // la etiqueta termina aquí: el jugador recupera el control y puede hacer clic

act2_hotspot_boat:
  talk izumo idle "Una barca vieja."
  // termina sin jump: el jugador sigue explorando
```

- **Cuando una etiqueta termina sin `jump`, el control vuelve al jugador** y puede hacer clic en otro hotspot.
- Mientras hay un diálogo en curso, los hotspots no responden.
- `visited?` / `mark_visited` son comandos propios del juego para distinguir la primera visita de las siguientes. Se guardan con la partida.

### 7.4 Activar y desactivar hotspots

```narrat
  set_button act2_harbour_boat false     // ocultar (p. ej. tras coger el objeto)
  set_button act2_harbour_boat true      // volver a mostrar
```

Para un hotspot que **no** debe estar visible al principio, pon `enabled: false` en el `.yaml` y actívalo desde el script cuando toque.

### 7.5 Ir de una escena a otra

Crea un hotspot de salida cuya `action` sea la etiqueta de entrada de la otra escena:

```yaml
  act2_harbour_exit_town:
    enabled: true
    text: Al pueblo
    cssClass: hotspot
    position: { left: 0, top: 200, width: 80, height: 400 }
    action: act2_town_enter
```

### 7.6 Mapa del mundo

En la barra de menú del juego hay un botón **Map** que abre el mapa. Cada **zona** es un sello sobre el mapa:

| Sello | Estado | Qué ve el jugador |
|---|---|---|
| Tinta gris, nombre `???` | bloqueada | La pista `lockedHint` para desbloquearla |
| Bermellón que late | desbloqueada | Nombre, descripción y botón **Travel** |
| Bermellón con aro azul | zona actual | "You are here" |

Cuando se desbloquea una zona aparece un aviso, el botón **Map** muestra un punto rojo y la zona lleva la etiqueta **New** hasta que el jugador abre el mapa. Solo se puede viajar cuando no hay ningún diálogo en curso (igual que con los hotspots).

**1. Declarar las zonas** en `config/map.yaml` del acto (y que el `index.ts` del acto lo incluya en `gameConfig: { worldMap: [map] }`; la plantilla ya lo trae):

```yaml
zones:
  act2_harbour:
    name: Harbour
    description: Boats and fishermen.          # opcional
    lockedHint: Ask around town about the sea. # opcional: pista mientras está bloqueada
    position: { left: 640, top: 360 }          # centro del sello, en píxeles del mapa 1280 × 720
    action: act2_harbour_enter                 # etiqueta que se ejecuta al viajar
    unlocked: true                             # opcional: solo si se conoce desde el principio
```

La imagen del mapa se cambia en `src/content/global/config/map.yaml` (`background`). Si el mapa no mide 1280 × 720, añade allí `size: { width: ..., height: ... }`.

**2. Desbloquear la zona** desde el script, como premio al resolver un puzzle o ganar un minijuego:

```narrat
act2_play_konpira:
  if (konpira_fune normal):
    talk izumo idle "He ganado. Ahora sé dónde está el puerto."
    unlock_zone act2_harbour
```

| Comando | Qué hace |
|---|---|
| `unlock_zone act2_harbour` | Desbloquea la zona y muestra el aviso (solo la primera vez). |
| `if (zone_unlocked? act2_harbour):` | Consulta si ya está desbloqueada. |
| `set_current_zone act2_harbour` | Marca "estás aquí" (también la desbloquea). Ponlo al entrar en una zona por historia, sin pasar por el mapa. |
| `open_map` | Abre el mapa, por ejemplo al terminar un acto para que el jugador elija adónde ir. |

**3. Escribir la etiqueta de llegada** (`action`). Al viajar se cierra el mapa y se salta a esa etiqueta; lo normal es que cambie de escena y devuelva el control al jugador:

```narrat
act2_travel_harbour:
  set_screen act2_harbour
  jump act2_harbour_enter
```

El estado del mapa (zonas desbloqueadas y actual) se guarda con la partida. Hay un ejemplo completo en `act1-day1`: `config/map.yaml`, `scripts/map.narrat`, y los `unlock_zone` de `room.narrat` (ganar al Konpira desbloquea el santuario; salir de la habitación, las calles).

> Los textos de la interfaz del mapa ("Map", "Travel", "You are here"...) están en `src/game/world-map/worldMapTexts.ts`.

### 7.7 Puzzles

Un puzzle se **declara** en `config/puzzles.yaml` del acto y se **abre** desde el script con `solve_puzzle`. Se abre una ventana sobre la escena y el juego se encarga de comprobar la respuesta, contar los intentos, dar las pistas y entregar la recompensa. Todo se guarda con la partida.

Hay dos tipos:

| Tipo | Qué hace el jugador | Para |
|---|---|---|
| `code` | Escribe una respuesta | Contraseñas, acertijos |
| `code` + `symbols` | Gira una rueda por cada carácter de la respuesta | Candados de combinación |
| `items` | Elige uno o varios objetos de su inventario | Usar una llave, combinar objetos |

**1. Declararlo** en `config/puzzles.yaml`:

```yaml
puzzles:
  act2_riddle_gate:                 # respuesta escrita
    type: code
    title: The temple gate
    prompt: "What has roots nobody sees, and is taller than trees?"
    answer: A mountain
    hints:                          # opcional: se revelan una a una
      - It never moves.
      - You can see one from Izumo's room.
    reward:                         # opcional
      zone: act2_temple             # desbloquea una zona del mapa

  act1_desk_lock:                   # candado de ruedas
    type: code
    title: The drawer lock
    prompt: Three wheels of kanji turn on the lock of the drawer.
    symbols: [日, 月, 山, 川, 波, 風]  # lo que muestra cada rueda (un carácter cada uno)
    answer: 日山波                   # una rueda por carácter
    reward:
      items:
        act1_rusty_key: 1           # objeto: cantidad

  act2_lantern:                     # usar objetos
    type: items
    title: The dark lantern
    prompt: The lantern is cold and empty.
    requires: [act2_oil, act2_matches]   # varios = hay que usarlos juntos
    consume: true                   # opcional (true por defecto): los objetos se gastan
```

- Las respuestas escritas no distinguen mayúsculas, tildes ni espacios de más: `"  el Dragón "` acierta `El dragon`.
- Las respuestas numéricas (`answer: 1234`) también valen.
- La recompensa se da sola al resolverlo: los objetos salen con su tarjeta y la zona con su aviso. No hace falta escribir `add_item` ni `unlock_zone`.

**2. Abrirlo** desde el script:

```narrat
act1_hotspot_desk:
  if (puzzle_solved? act1_desk_lock):
    talk izumo idle "The drawer is empty now."
  else:
    "The drawer is locked. Three wheels with kanji turn on its lock."
    if (solve_puzzle act1_desk_lock):
      "Click. Inside the drawer there is a rusty key."
    else:
      talk izumo idle "Maybe there's a clue somewhere in this room."
```

| Comando | Qué hace |
|---|---|
| `if (solve_puzzle act1_desk_lock):` | Abre el puzzle. Devuelve `true` si lo resuelve (la recompensa ya se ha dado) y `false` si el jugador pulsa **Leave it** o Escape. Si ya estaba resuelto, devuelve `true` sin abrir nada. |
| `if (puzzle_solved? act1_desk_lock):` | Consulta si ya está resuelto. |
| `if (> (puzzle_attempts? act1_desk_lock) 3):` | Intentos hechos hasta ahora. Sirve para que un personaje reaccione si el jugador se atasca. |

El jugador puede intentarlo tantas veces como quiera sin cerrar la ventana. Las pistas que ya ha visto siguen ahí la próxima vez que lo abra.

> En un puzzle de objetos, si el jugador no lleva nada se le dice que no tiene nada útil. Si sabes que necesita un objeto concreto, puedes comprobarlo antes con `has_item?`, como hace la puerta en `act1-day1/scripts/room.narrat`.

Hay un ejemplo completo en el Acto 1: el cajón del escritorio es un candado de kanji cuya pista es el pergamino del fondo (sol, montaña y ola, de arriba abajo), y la puerta se abre usando la llave que hay dentro. Los textos de la ventana ("Try", "Leave it", "Hint"...) están en `src/game/puzzles/puzzleTexts.ts`.

---

## 8. Objetos e inventario

`config/items.yaml`:

```yaml
items:
  act2_old_map:
    name: Mapa viejo
    description: Un mapa del puerto con una cruz roja.
    icon: img/items/act2/old_map.webp
    category: key_items           # categoría definida en global/config/items.yaml
    onUse:                        # opcional: qué pasa al usarlo desde el inventario
      action: run
      label: act2_use_old_map
```

En los scripts:

```narrat
  add_item act2_old_map 1
  remove_item act2_old_map 1
  if (has_item? act2_old_map 1):
    "Tienes el mapa."
```

**Al obtener un objeto** (`add_item`) aparece automáticamente una tarjeta en el centro de la pantalla con su **icono, nombre y descripción** (y "× N" si son varios). No hace falta escribir nada más en el script. La tarjeta se cierra sola a los 3,5 s o al hacer clic, y si se obtienen varios objetos seguidos se muestran uno detrás de otro.

Por eso conviene que cada objeto tenga:

- un **icono cuadrado** legible a 128 × 128 px (es el tamaño al que se ve en la tarjeta);
- una **descripción corta**, de una o dos líneas.

> El texto de cabecera ("Item obtained") y la duración se cambian en `src/game/plugins/index.ts`.

---

## 9. Misiones

`config/quests.yaml`:

```yaml
quests:
  act2_find_boat:
    title: Una barca para huir
    description: Izumo necesita salir de la isla.
    category: main
    objectives:
      talk_fisherman:
        description: Habla con el pescador.
      get_oars:
        description: Consigue unos remos.
        hidden: true            # no se ve hasta que se inicia
```

En los scripts:

```narrat
  start_quest act2_find_boat
  start_objective act2_find_boat get_oars
  complete_objective act2_find_boat talk_fisherman
  complete_quest act2_find_boat
  if (objective_completed? act2_find_boat get_oars):
    "Ya tienes los remos."
```

---

## 10. Música y efectos de sonido

1. Guarda el archivo en `public/audio/music/` o `public/audio/sfx/` (`.mp3` u `.ogg`).
2. Decláralo en el `config/audio.yaml` del acto:

   ```yaml
   files:
     act2_harbour_theme:
       src: audio/music/act2_harbour_theme.mp3
       loop: true
     act2_door_creak:
       src: audio/sfx/act2_door_creak.mp3
   ```

3. Úsalo en los scripts:

   ```narrat
     play music act2_harbour_theme
     play sound act2_door_creak
     stop music
   ```

El volumen general y los fundidos se configuran en `src/content/global/config/audio.yaml`.

---

## 11. Actos y días

La historia dura **tres días** y se cuenta en **tres actos**: un acto = un día. Cada acto es una carpeta autocontenida en `src/content/acts/`, que ya existe y está registrada:

| Acto | Día | Carpeta | Prefijo de IDs | Etiqueta de entrada |
|---|---|---|---|---|
| I | 1 | `acts/act1-day1/` | `act1_` | `act1_start` |
| II | 2 | `acts/act2-day2/` | `act2_` | `act2_start` |
| III | 3 | `acts/act3-day3/` | `act3_` | `act3_start` |

### 11.1 Empezar un acto (y un día)

La etiqueta de entrada de cada acto empieza con `start_act`:

```narrat
act2_start:
  start_act 2 "The market"     // el título es opcional
  set_screen act2_market
```

`start_act` muestra a pantalla completa el cartel **Act II · Day 2 · The market** y espera a que el jugador haga clic (o a que pasen unos segundos). Además actualiza el indicador **Day 2** de la esquina superior izquierda, que se guarda con la partida.

### 11.2 Pasar al acto siguiente

Al final de un acto, salta a la entrada del siguiente:

```narrat
act1_end:
  talk izumo idle "It opens!"
  jump act2_start
```

No hace falta nada más: cuando `start_act 2` ve que el día 1 estaba en curso, primero reproduce la **animación de anochecer** (el sol bermellón se pone tras el Fuji, el cielo pasa por el ocaso a la noche, sale la luna y aparecen las estrellas, con el texto *"The first day comes to an end"*) y desde la noche aparece el cartel del día siguiente. Dura unos 6 segundos y el jugador puede saltarla con un clic.

**El último día** no tiene un `start_act` detrás, así que su anochecer se pone a mano con `end_day`. La noche se funde de vuelta al juego y el script sigue:

```narrat
act3_end:
  talk izumo idle "It's over."
  end_day
  "The end."
```

> Si usas `end_day` justo antes de `jump act2_start`, el anochecer no se repite: `start_act` ya sabe que ese día terminó.

> Los textos del cartel y del anochecer ("Act II", "Day 2", "The first day comes to an end"...) están en `src/game/acts/actTexts.ts`.

### 11.3 Consultar en qué día estamos

Útil en salas o diálogos que se repiten en varios días:

```narrat
act1_hotspot_lantern:
  if (== (current_act?) 1):
    talk izumo idle "Still the first day."
  else:
    talk izumo idle "This lantern again."
```

`current_act?` devuelve `1`, `2` o `3` (y `0` antes del primer `start_act`).

### 11.4 Contenido que dura varios días

Cada sala, objeto, misión o zona del mapa se declara **una sola vez**, en el acto donde aparece por primera vez, con el prefijo de ese acto. Después se puede usar desde cualquier acto. Por ejemplo, si la habitación de Izumo sale en los tres días, sigue llamándose `act1_room` el día 3.

### 11.5 Añadir scripts a un acto

Si añades más scripts a un acto, impórtalos en su `index.ts` y añádelos a `scripts: [...]`. Un archivo `.narrat` que no esté importado **no existe** para el juego.

> Para probar un acto directamente sin jugar los anteriores, cambia temporalmente el `jump` de `src/content/global/scripts/main.narrat` (p. ej. `jump act2_start`). No subas ese cambio.

> La carpeta `acts/_template/` es una plantilla de ejemplo (no está registrada) con la estructura mínima de un acto.

---

## 12. Probar y resolver errores

Abre la consola del navegador (**F12 → Console**) cuando algo no funcione. En modo desarrollo Narrat también muestra los errores de script en pantalla.

| Síntoma / mensaje | Causa | Solución |
|---|---|---|
| `Config conflict: "buttons.buttons.door..." is defined in both "A" and "B"` | Dos archivos usan el mismo ID | Renombra uno con el prefijo de su acto |
| `Unknown command xxx` | Comando mal escrito o falta un `talk` delante | Revisa la ortografía; las líneas de personaje empiezan por `talk` |
| `Wrong double indentation` / `Can't detect indentation level` | Sangría incorrecta | Usa siempre 2 espacios, sin tabuladores |
| `Button X doesn't exist in the config` | `set_button` con un ID que no está en `buttons.yaml` | Revisa el ID |
| `Map zone "X" doesn't exist` | `unlock_zone` u otro comando de mapa con un ID que no está en ningún `map.yaml` | Revisa el ID o el `gameConfig` del acto |
| `Character "X" has no figure "Y"` | `show_character` con un personaje o pose que no está en `stage.yaml` | Revisa el nombre; el mensaje lista las poses válidas |
| `Puzzle "X" doesn't exist` | `solve_puzzle` u otro comando de puzzles con un ID que no está en ningún `puzzles.yaml` | Revisa el ID o el `gameConfig` del acto |
| `puzzles config: puzzle "X" ...` | A un puzzle le falta `title`, `prompt`, `answer` o `requires`; o la respuesta usa un símbolo que no está en `symbols`; o la recompensa apunta a una zona que no existe | Corrige el puzzle en `puzzles.yaml` |
| `worldMap config: zone "X" needs ...` | A una zona le falta `name`, `action` o `position`, o está fuera del mapa | Completa la zona en `map.yaml` |
| Imagen que no aparece (404 en consola) | Ruta mal escrita o con `public/` | Ruta relativa a `public/`, respeta mayúsculas |
| El hotspot no está donde debería | El fondo no mide 1280 × 720 | Reescala el fondo o recalcula coordenadas |
| Cambié un `.yaml` y no pasa nada | La página debería recargarse sola; si `pnpm start` llevaba abierto desde antes de este cambio, no lo hará | Reinicia `pnpm start` y pulsa F5 |
| Errores raros que no salen en una partida nueva (`label ... not found`, `zone ... doesn't exist`) | La página tiene a medias una versión antigua del contenido | Pulsa F5 y empieza una partida nueva |
| Un acto no empieza | Falta el `jump actN_start` al final del acto anterior | Ver [sección 11](#11-actos-y-días) |
| Un `.narrat` nuevo "no existe" | No está importado en el `index.ts` del acto | Impórtalo y añádelo a `scripts` |

**Checklist antes de subir cambios**

- [ ] El juego arranca con `pnpm start` sin errores en consola.
- [ ] He jugado el tramo que he cambiado de principio a fin.
- [ ] Todos mis IDs y variables llevan el prefijo del acto.
- [ ] `pnpm run type-check` pasa.
- [ ] No he dejado cambiado el `jump` de `main.narrat` para pruebas.

Documentación completa de comandos de Narrat: <https://docs.narrat.dev>

---

## 13. Para programadores

### 13.1 Arquitectura

```
src/
├── index.ts            Composition root: une contenido + plugins + motor. Nada más.
├── core/               Infraestructura genérica, sin conocimiento de la historia
│   ├── bootstrap.ts                 arranca Narrat a partir de un GameManifest
│   └── content/
│       ├── ContentModule.ts         contrato de un módulo de contenido
│       ├── ContentAssembler.ts      módulos → scripts + config para Narrat
│       ├── ConfigMergeStrategy.ts   abstracción de la estrategia de fusión
│       └── StrictDeepMerge.ts       fusión profunda que falla ante IDs duplicados
├── game/               Mecánicas propias del juego (extensiones del motor)
│   ├── plugins/index.ts             único registro de plugins
│   ├── plugins/SteamPlugin.ts
│   ├── visits/                      mecánica "primera visita" (ejemplo de referencia)
│   │   ├── VisitTracker.ts          dominio puro, sin dependencias de Narrat
│   │   ├── visitCommands.ts         comandos .narrat (dependen de la interfaz VisitRegistry)
│   │   ├── visitsStore.ts           persistencia en partidas guardadas
│   │   └── VisitsPlugin.ts          adaptador que lo registra en Narrat
│   ├── dialog/                      cuadro de diálogo de una sola línea
│   ├── item-reveal/                 tarjeta al obtener un objeto
│   ├── acts/                        actos y días
│   │   ├── StoryCalendar.ts         dominio puro: acto actual (1 acto = 1 día)
│   │   ├── actCommands.ts           start_act, end_day, current_act?
│   │   ├── DomActViews.ts           anochecer, cartel "Act II · Day 2" e indicador del día
│   │   └── ActsPlugin.ts            adaptador; el número de actos está en plugins/index.ts
│   (scripts/excel-to-narrat.mjs: genera los diálogos desde el Excel, ver 6.10)
│   ├── flashback/                   transición de nubes de los recuerdos (start_flashback, end_flashback)
│   ├── stage/                       personajes en escena (show_character)
│   │   ├── Stage.ts                 dominio puro: qué personaje está en qué habitación, con qué pose y dónde
│   │   ├── stageCommands.ts         show_character, hide_character, hide_characters y syncStage
│   │   ├── StagePlugin.ts           adaptador: redibuja al cambiar de escena, clics, guardado
│   │   └── NarratStageView.ts       los dibuja como sprites de narrat (escala, posición, fundido)
│   ├── puzzles/                     puzzles (solve_puzzle)
│   │   ├── Puzzle.ts                dominio puro: definiciones, respuestas, intentos y pistas
│   │   ├── puzzleConfig.ts          valida la sección puzzles de los puzzles.yaml
│   │   ├── puzzleCommands.ts        solve_puzzle, puzzle_solved?, puzzle_attempts?
│   │   ├── DomPuzzleView.ts         ventana: respuesta escrita, ruedas o inventario
│   │   └── PuzzlesPlugin.ts         adaptador: inventario de narrat y recompensas (objetos + zonas)
│   ├── world-map/                   mapa del mundo (botón Map del menú)
│   │   ├── WorldMap.ts              dominio puro: zonas desbloqueadas, actual y no vistas
│   │   ├── worldMapConfig.ts        valida la sección worldMap de los map.yaml
│   │   ├── worldMapCommands.ts      unlock_zone, zone_unlocked?, set_current_zone, open_map
│   │   ├── worldMapStore.ts         persistencia en partidas guardadas
│   │   ├── WorldMapTab.ts           ventana del mapa (componente Vue, depende de la interfaz Traveler)
│   │   └── WorldMapPlugin.ts        adaptador: botón de menú, comandos y viaje con jumpToLabel
│   └── konpira/                     minijuego Konpira Fune Fune
│       ├── KonpiraMatch.ts          reglas puras, sin tiempo ni pantalla
│       ├── KonpiraOpponent.ts       rival; KonpiraDifficulty.ts, sus parámetros
│       ├── KonpiraGame.ts           bucle de ritmo (depende de las interfaces de KonpiraView.ts)
│       ├── DomKonpiraView.ts        pantalla; WebAudioKonpiraSound.ts, sonido
│       ├── konpiraCommands.ts       comando konpira_fune
│       └── KonpiraPlugin.ts         adaptador que lo registra en Narrat
└── content/            Datos: lo que edita el equipo narrativo
```

Cómo se aplican los principios:

| Principio | Dónde |
|---|---|
| **S**ingle responsibility | `ContentAssembler` ensambla, `StrictDeepMerge` fusiona, `VisitTracker` modela, `VisitsPlugin` adapta, `bootstrap` arranca. |
| **O**pen/closed | Un acto, personaje o mecánica nueva se **añade** (carpeta + una línea en una lista); no se modifica código existente. |
| **L**iskov | Cualquier `ConfigMergeStrategy` es intercambiable en `ContentAssembler`. |
| **I**nterface segregation | Los comandos solo ven `VisitRegistry` (`markVisited`/`hasVisited`), no los métodos de guardado del tracker. |
| **D**ependency inversion | `ContentAssembler` depende de la abstracción `ConfigMergeStrategy`; los comandos dependen de `VisitRegistry`. Las dependencias se inyectan por constructor en `createPlugins()`. |

Otras decisiones:

- **CQS** en los comandos: `mark_visited` cambia estado, `visited?` solo consulta. Las consultas acaban en `?`, como las nativas (`has_item?`).
- **Fallo temprano:** IDs duplicados, módulos repetidos o secciones obligatorias ausentes (`common`, `screens`) detienen el arranque con un mensaje claro en lugar de producir comportamientos raros en mitad de una partida.
- El contenido no se referencia entre módulos desde código; solo Narrat los conecta en tiempo de ejecución mediante etiquetas e IDs.

### 13.2 Añadir una mecánica nueva (comando `.narrat` propio)

Usa `game/visits/` como plantilla:

1. **Dominio** (`game/<mecanica>/<Nombre>.ts`): clase TypeScript pura, sin importar `narrat`. Expón una interfaz pequeña con lo que necesitan los comandos.
2. **Comandos** (`<mecanica>Commands.ts`): una función `create...Commands(dep: Interfaz)` que devuelva `CommandPlugin.FromOptions({ keyword, argTypes, runner })`. El `runner` lee `cmd.options.<arg>` y lo que devuelva es el valor de la expresión en el script.
3. **Persistencia** (si el estado debe guardarse): un store de Pinia con acciones `save`/`load` expuesto vía `customStores`.
4. **Plugin** (`<Nombre>Plugin.ts`): extiende `NarratPlugin`, define `pluginId`, `customCommands`, `customStores` y `reset()`.
5. **Registro**: añádelo en `game/plugins/index.ts`.
6. Documenta el comando nuevo en la sección correspondiente de esta guía.

> ⚠️ **Bug conocido de Narrat 4.1.18:** los hooks `save()`/`load()` a nivel de plugin fallan (`Cannot set properties of undefined`) porque el objeto de guardado nunca inicializa su campo `plugins`. Usa siempre `customStores` para persistir estado (ver `visitsStore.ts`). `reset()` del plugin sí funciona.

### 13.3 Añadir una sección de configuración nueva a un módulo

Cualquier clave de `ModuleConfigInput` de Narrat (`achievements`, `skills`, `choices`...) puede repartirse entre varios módulos: añade la clave al objeto `config` del módulo con un array de `.yaml`. Reglas de fusión de `StrictDeepMerge`: los objetos se fusionan por clave, los arrays se concatenan y un mismo valor definido dos veces es un error.

### 13.4 Configuración propia de una mecánica (`gameConfig`)

Si una mecánica necesita datos que Narrat no entiende (como las zonas del mapa), el módulo los declara en `gameConfig: { <seccion>: [yaml...] }`. `ContentAssembler` los fusiona con las mismas reglas y `bootstrap` se los pasa a `createPlugins(gameConfig)`, que los valida (p. ej. `parseWorldMapConfig`) e inyecta en el plugin. Así el contenido sigue sin importarse desde el código del juego.
