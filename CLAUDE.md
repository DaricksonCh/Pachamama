@AGENTS.md

# Solo para Claude Code

## Cuándo delegar

- **Directamente:** cambios pequeños y claros, o cuando explicar la tarea cueste más que hacerla.
- **`Explore`:** antes de cambiar una parte desconocida.
- **Subagente de implementación:** tareas grandes e independientes. Nunca dos escribiendo en los mismos archivos.
- **`code-reviewer`:** antes de fusionar una rama con código en `development`.
- **`qa-tester`:** al cerrar una fase.
- **`security-privacy-reviewer`:** formularios, datos personales, auth, páginas legales y deploy.

Pasar a cada subagente el objetivo, los archivos, las decisiones ya tomadas y qué debe devolver. La sesión principal comprueba el resultado.

## Modelos

- **Haiku:** explorar, re-revisiones pequeñas y tareas mecánicas.
- **Sonnet:** implementar, revisar código y QA.
- **Opus:** `security-privacy-reviewer`. En otro caso, solo si una tarea falla 2 veces o es diseño difícil, avisando antes al usuario.

## Modo plan y contexto

- Recomendar el modo plan en cambios de arquitectura o base de datos, tareas que afecten a varias capas y errores de causa desconocida.
- `/clear` al cerrar cada fase; `/compact` si el contexto crece a mitad.
