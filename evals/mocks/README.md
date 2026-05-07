# Eval mocks

Synthetic website HTML used by promptfoo so evals don't hit real sites.

The chat agent eval test cases under `../cases/` embed inlined `chunks:` text,
which is the post-Readability output the website-fetcher would produce. If
you want to add a fully-mocked end-to-end eval (fetch -> chunk -> embed -> chat),
drop the synthetic HTML in this folder and wire it through a custom provider.
