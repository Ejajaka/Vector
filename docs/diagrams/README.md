# Report diagrams

All flowcharts in the report are generated from the Mermaid sources in this directory. The raster files embedded in the report are deterministic renders of these sources; no AI image generation was used.

| Source | Report figure | Content |
| --- | --- | --- |
| `fig1_1_concept.mmd` | Figure 1.1 | Requirement-to-interface concept flow |
| `fig3_1_pipeline.mmd` | Figure 3.1 | Seven-stage prompt compilation pipeline |
| `fig5_1_architecture.mmd` | Figure 5.1 | Layered system architecture |
| `fig7_5_sync.mmd` | Figure 7.5 | Cross-client synchronisation topology |

Render command:

```powershell
npx -y @mermaid-js/mermaid-cli -i fig1_1_concept.mmd -o fig1_1_concept.png --size 2400 -b white
```

The remaining figures are deterministic matplotlib charts (Figures 7.1, 7.2 and 7.4), application-generated wireframes (Figure 7.3), and the official Amrita Vishwa Vidyapeetham logo on the cover. No figure is AI-generated.
