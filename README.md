# AVEX Creative Manager

Plataforma de gestão criativa, controlo de projetos, documentos (Excel/Word), relatórios financeiros em Kwanza (`Kz`), fila de tarefas e controlo de ponto com sincronização em tempo real via Firebase Firestore.

## Hospedagem Automática no GitHub Pages

Este projeto já inclui todos os mecanismos configurados para funcionar no **GitHub Pages** assim que enviar o código para o seu repositório:

1. **Enviar o projeto para o GitHub**:
   - Utilize o botão **GitHub** na barra de ferramentas (ou o botão exibido no chat) para criar/ligar o seu repositório e fazer *push* dos ficheiros.
2. **Ativar o GitHub Pages**:
   - No seu repositório no GitHub, aceda a **Settings → Pages**.
   - Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. **Publicação automática**:
   - O workflow em `.github/workflows/deploy.yml` irá instalar as dependências, validar o TypeScript, compilar a aplicação com o caminho base correto do repositório (`VITE_BASE_PATH`) e publicar em `https://<seu-utilizador>.github.io/<nome-do-repositorio>/`.
   - Pode também iniciar uma publicação manual a qualquer momento no separador **Actions** do GitHub.

### Variáveis Opcionais (GitHub Secrets)
- `VITE_GEMINI_API_KEY` *(opcional)*: Adicione em **Settings → Secrets and variables → Actions** caso pretenda usar geração de textos por IA diretamente no site publicado (sem esta chave, a aplicação continua a funcionar normalmente com modelos padrão).

## Desenvolvimento Local

```bash
npm install
npm run dev
```

Para validar e gerar o pacote de produção:

```bash
npm run lint
npm run build:gh-pages
```
