# XLSX LinkedIn

Transforma a planilha de estatísticas que o LinkedIn exporta em cartão animado, gráficos, metas e relatório em Excel.

**No ar:** https://xlsx-linkedin.vercel.app

![Prévia do XLSX LinkedIn, com números de exemplo](public/img/og.png)

## Como usar

1. No LinkedIn, abra as [estatísticas de conteúdo](https://www.linkedin.com/analytics/creator/content/?metricType=IMPRESSIONS&timeRange=past_365_days), escolha 365 dias e clique em **Exportar**.
2. No site, escolha o arquivo `AggregateAnalytics_….xlsx`.
3. Ajuste números, cor e fundo, e baixe o cartão.

Para incluir candidaturas, vagas salvas, conexões e convites, [peça uma cópia dos seus dados](https://www.linkedin.com/mypreferences/d/download-my-data) e escolha o `.zip` junto.

## O que faz

- **Cartão em três formatos:** post em pé (1080 × 1350), quadrado (1080 × 1080) e capa do perfil (1584 × 396). GIF ou imagem parada; a capa sai só como imagem.
- **Planilha de números:** clique em uma célula para ver o valor exato e como ele é calculado.
- **Comparação:** últimos 30, 90 ou 180 dias contra o período anterior.
- **Meta de seguidores:** data estimada pelo ritmo recente.
- **Melhores posts:** com link, por impressões, engajamentos ou taxa.
- **Público:** separa quem vê seus posts de quem segue você.
- **Relatório em Excel:** resumo, meses, dias, posts e público.
- **Textos prontos:** três modelos de post e um resumo para o currículo.

## Privacidade

Tudo é processado no navegador. O site não tem servidor de dados, cadastro, cookies nem medição de uso, e a política de segurança da página bloqueia conexões para fora. A hospedagem pode registrar acessos técnicos.

## Limites

- O LinkedIn não exporta visitas ao perfil, respostas nem entrevistas. Esses números são preenchidos à mão.
- O arquivo não desconta quem deixou de seguir, então a soma de novos seguidores pode passar do total, e a meta é uma estimativa.
- Porcentagens "menos de 1%" contam como zero, então "público que decide" é o valor mínimo.
- A leitura do `.zip` da conta foi testada com arquivos de exemplo, ainda não com um arquivo real.

## Desenvolvimento

Precisa do Node 22 ou mais novo. Não há dependências para instalar.

```bash
npm run servir   # http://localhost:8137
npm test
```

## Licença

MIT. Veja [LICENSE](LICENSE) e [NOTICE.md](NOTICE.md). Fontes Barlow e Barlow Condensed sob a licença OFL, em `public/fontes`.

Projeto independente, sem vínculo com o LinkedIn.
