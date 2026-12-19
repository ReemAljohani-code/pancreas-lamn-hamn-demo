# Pancreas, LAMN & HAMN

Developed by **Reem Aljohani**.

[Open the interactive teaching models](https://reemaljohani-code.github.io/pancreas-lamn-hamn-demo/)

- [Pancreatic ductal adenocarcinoma](https://reemaljohani-code.github.io/pancreas-lamn-hamn-demo/#pancreas) • Rotate the model, drag the tumor edge, enter a diameter in centimeters, and explore vessel involvement.
- [Low-grade appendiceal mucinous neoplasm (LAMN)](https://reemaljohani-code.github.io/pancreas-lamn-hamn-demo/#lamn) • Explore four illustrated categories.
- [High-grade appendiceal mucinous neoplasm (HAMN)](https://reemaljohani-code.github.io/pancreas-lamn-hamn-demo/#hamn) • Explore six illustrated categories.

In the appendix diagrams, drag the circular handle, use the up and down arrow keys, or select a category. Choose Reset to return to the initial example.

These illustrations are for education only. Medical and anatomical review is pending. Do not use them for patient care. The About & sources dialog links to the CAP protocols used by the project.

## Development

Use Node.js 22 or later and pnpm. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Run `pnpm test` to check staging logic, tissue depth controls, and specimen geometry. Run `pnpm build` to regenerate the static site in `docs`. GitHub Pages serves that directory from the main branch.
