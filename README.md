# CodeSnap Studio

Turn code into a VS Code style snippet image. Type or paste code, pick a theme, background and size, then download a high resolution PNG. Similar to Carbon or ray.so code screenshot tools.
## live link 
https://codesnapstudio.vercel.app/

## Features

- Syntax highlighting for JavaScript/JSX/TS, Python, HTML, CSS, C/C++/Java, Bash, JSON and plain text
- Themes: VS Code Dark+, VS Code Light+, One Dark, Dracula
- Gradient and solid backgrounds, plus transparent export
- Customizable font, font size, padding, minimum width, line numbers and status bar
- Adjustable export scale (2x HD to 6x Print) with automatic size limits
- Settings saved in `localStorage`, with Tab indentation in the editor
- Custom styled scrollbars and SVG favicon

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page markup |
| `style.css` | Layout, theming and custom scrollbar styles |
| `app.js` | Syntax highlighting, canvas rendering and PNG download |
| `favicon.svg` | Site icon |

## Usage

Open `index.html` in a browser, or serve the folder with any static server (e.g. `npx serve .`). No build step or dependencies required.


Made with love by Developer Lokesh.
