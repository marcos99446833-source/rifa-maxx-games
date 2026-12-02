# Rifa Maxx Games: como colocar no ar no Netlify

O site tem duas partes:
- **Site dos clientes:** `seusite.netlify.app`
- **Painel admin:** `seusite.netlify.app/admin`, que pede senha

Tudo que você salva no painel vai direto para o site dos clientes. A página deles também se atualiza sozinha a cada 20 segundos.

> Importante: **não use o "arrastar e soltar" do Netlify.** Esse método não ativa o servidor que salva os dados. Use uma das opções abaixo.

## Opção A: pelo GitHub (a mais fácil)
1. Crie um repositório no GitHub e envie todos os arquivos desta pasta.
2. No Netlify, clique em **Add new site → Import an existing project → GitHub** e escolha o repositório. Deixe as configurações como estão.
3. Antes de publicar (ou logo depois), vá em **Site configuration → Environment variables → Add a variable**:
   - Key: `ADMIN_PASSWORD`
   - Value: a senha do painel (use uma senha forte)
4. Clique em **Deploys → Trigger deploy → Deploy site**.

## Opção B: pelo computador (Netlify CLI)
É preciso ter o Node.js instalado. Abra o terminal dentro desta pasta e rode:
```
npm install
npx netlify-cli login
npx netlify-cli init
npx netlify-cli env:set ADMIN_PASSWORD "sua-senha-forte"
npx netlify-cli deploy --prod
```

## Primeiro acesso
1. Abra `/admin`, digite a senha e clique em **Abrir painel admin**.
2. Em **Rifa**: nome da rifa, prêmio, valor, moeda e data do sorteio.
3. Em **Aparência**: cores, logo e foto do prêmio.
4. Em **Textos do site**: todos os textos da página.
5. Em **WhatsApp**: o número e a mensagem.
6. Em **Números**: quantidade de números e marcação em lote. Você também pode tocar direto nos números da tabela (cada toque passa por disponível, reservado e vendido).
7. Clique em **Salvar alterações**.

## Publicar o resultado
Em `/admin`, abra **Resultado**, informe o número sorteado e clique em **Publicar resultado**. O destaque só aparece no site depois da publicação. Se quiser divulgar o nome do vencedor, preencha o campo opcional; o painel não usa o nome cadastrado na lista de compradores.

Para apagar o número e o nome do vencedor e retirar o destaque do site público, clique em **Limpar resultado** e confirme. A remoção não altera vendas, reservas nem compradores.

Para trocar a senha, altere `ADMIN_PASSWORD` no Netlify e faça um novo deploy.
