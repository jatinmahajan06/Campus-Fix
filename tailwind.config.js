/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#070E1C",
          900: "#0B1528",
          800: "#132342",
          700: "#1C335E",
          600: "#28467E"
        },
        brand: {
          50: "#EFF7FC",
          100: "#DCEEF9",
          500: "#188CD8",
          600: "#0274BE",
          700: "#015D99",
          800: "#014A7A"
        },
        teal: {
          700: "#0F766E",
          600: "#0D9488",
          50: "#F0FDFA"
        },
        canvas: "#F5F5F5"
      },
      fontFamily: {
        sans: [
          "Open Sans",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif"
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace"
        ]
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(11, 21, 40, 0.04)",
        card: "0 1px 3px 0 rgba(11, 21, 40, 0.05), 0 1px 2px -1px rgba(11, 21, 40, 0.03)",
        elevated: "0 8px 24px -4px rgba(11, 21, 40, 0.08), 0 2px 6px -1px rgba(11, 21, 40, 0.04)"
      }
    }
  },
  plugins: []
};
