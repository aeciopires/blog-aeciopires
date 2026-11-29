---
title: "Primeiros passos com SaltStack"
slug: "primeiros-passos-com-saltstack"
date: 2018-10-13T15:28:07-03:00
lastmod: 2024-11-19T01:36:19-03:00
draft: false
categories: ["saltstack", "tutoriais"]
tags: ["saltstack", "zabbix"]
description: "O SaltStack é uma ferramenta de código-fonte aberto que realiza a gerência de configuração de servidores, serviços, contêineres e equipamentos de rede.…"
wp_id: 1896
---

![saltstack](/wp-content/uploads/2018/10/saltstack.png)

Olá!

O **[SaltStack](https://saltproject.io/)** é uma ferramenta de código-fonte aberto que realiza a gerência de configuração de servidores, serviços, contêineres e equipamentos de rede.
Ela é uma alternativa a ferramentas como: Ansible ([https://www.ansible.com](https://www.ansible.com)), Puppet ([https://puppet.com](https://puppet.com)) e Chef ([https://www.chef.io/chef](https://www.chef.io/chef)).

**Update:** [O SaltStack foi adquirido pela VMware em outubro de 2020](https://blogs.vmware.com/management/2020/10/vmware-completes-saltstack-acquisition-to-bolster-software-configuration-management-and-infrastructure-automation.html), mas parte do projeto continuará opensource no site [saltproject.io](https://saltproject.io/)

Estou começando a dar os primeiros passos com o SaltStack e quero compartilhar no fim desta página os links que já estudei até aqui e que servem de bússola para quem quer começar a usá-lo também. Esta página será atualizada à medida que eu encontrar mais documentos relevantes.

Antes de continuar, quero deixar registrado o meu agradecimento a [**Alisson de Oliveira**](https://www.linkedin.com/in/alisson-de-oliveira-43863a33/), colega de trabalho na [**Unirede**](https://www.unirede.net) que está me ajudando a dar os primeiros passos.

Links para estudos comparativos entre SaltStack, Puppet, Ansible e Chef estão no fim desta página.

Para criar o ambiente de teste (por exemplo, 1 master e 2 minions), siga o guia oficial de instalação, configuração e início do Salt:

[https://docs.saltproject.io/salt/user-guide/en/latest/topics/installation.html](https://docs.saltproject.io/salt/user-guide/en/latest/topics/installation.html)

Bons estudos!

**Documentação:**

- Guia do usuário: [https://docs.saltproject.io/salt/user-guide/en/latest/](https://docs.saltproject.io/salt/user-guide/en/latest/)
- Instalando o SaltStack no CentOS: [https://docs.saltproject.io/salt/install-guide/en/latest/topics/install-by-operating-system/linux-rpm.html](https://docs.saltproject.io/salt/install-guide/en/latest/topics/install-by-operating-system/linux-rpm.html)
- Instalando o SaltStack no Ubuntu: [https://docs.saltproject.io/salt/install-guide/en/latest/topics/install-by-operating-system/linux-deb.html](https://docs.saltproject.io/salt/install-guide/en/latest/topics/install-by-operating-system/linux-deb.html)
- Configurando o SaltStack: [https://docs.saltproject.io/en/latest/ref/configuration/index.html](https://docs.saltproject.io/en/latest/ref/configuration/index.html)
- Manual: [https://docs.saltproject.io/](https://docs.saltproject.io/)
- Lista de conteúdos: [https://docs.saltproject.io/en/latest/contents.html](https://docs.saltproject.io/en/latest/contents.html)
- Módulos: [https://docs.saltproject.io/en/latest/salt-modindex.html](https://docs.saltproject.io/en/latest/salt-modindex.html)
- Fórmulas (States): [https://github.com/saltstack-formulas](https://github.com/saltstack-formulas)

**Tutoriais, blogs e sites sobre SaltStack:**

- [https://www.tutorialspoint.com/saltstack](https://www.tutorialspoint.com/saltstack)
- [https://project-awesome.org/hbokh/awesome-saltstack](https://project-awesome.org/hbokh/awesome-saltstack)
- [https://www.digitalocean.com/community/tutorial\_series/managing-development-environments-with-saltstack](https://www.digitalocean.com/community/tutorial_series/managing-development-environments-with-saltstack)
- [https://www.infracloud.io/blogs/saltstack-tutorial-part-1/](https://www.infracloud.io/blogs/saltstack-tutorial-part-1/)
- [https://www.infracloud.io/blogs/saltstack-tutorial-part-2/](https://www.infracloud.io/blogs/saltstack-tutorial-part-2/)
- [https://www.mirantis.com/blog/introduction-to-salt-and-saltstack](https://www.mirantis.com/blog/introduction-to-salt-and-saltstack)
- [https://www.linuxjournal.com/content/getting-started-salt-stack-other-configuration-management-system-built-python](https://www.linuxjournal.com/content/getting-started-salt-stack-other-configuration-management-system-built-python)
- [https://bencane.com/2013/09/03/getting-started-with-saltstack-by-example-automatically-installing-nginx](https://bencane.com/2013/09/03/getting-started-with-saltstack-by-example-automatically-installing-nginx)
- [https://www.unixmen.com/saltstack-examples](https://www.unixmen.com/saltstack-examples)
- [https://www.yet.org/2016/09/salt/](https://www.yet.org/2016/09/salt/)
- [https://www.yet.org/2016/09/salt-formulas/](https://www.yet.org/2016/09/salt-formulas/)
- [https://www.yet.org/2016/10/reclass/](https://www.yet.org/2016/10/reclass/)
- [https://www.yet.org/2016/10/os-salt/](https://www.yet.org/2016/10/os-salt/)
- [https://www.linode.com/docs/applications/configuration-management/beginners-guide-to-salt/](https://www.linode.com/docs/applications/configuration-management/beginners-guide-to-salt/)
- [https://github.com/harkx/saltstack-cheatsheet/blob/master/README.md](https://github.com/harkx/saltstack-cheatsheet/blob/master/README.md)

**Vídeos:**

- [https://www.packtpub.com/networking-and-servers/learning-salt](https://www.packtpub.com/networking-and-servers/learning-salt)

**Livros:**

- [http://shop.oreilly.com/product/0636920033240.do](http://shop.oreilly.com/product/0636920033240.do)
- [https://www.packtpub.com/networking-and-servers/mastering-saltstack-second-edition](https://www.packtpub.com/networking-and-servers/mastering-saltstack-second-edition)
- [https://www.packtpub.com/networking-and-servers/learning-saltstack-second-edition](https://www.packtpub.com/networking-and-servers/learning-saltstack-second-edition)
- [https://www.packtpub.com/networking-and-servers/extending-saltstack](https://www.packtpub.com/networking-and-servers/extending-saltstack)
- [https://www.packtpub.com/networking-and-servers/mastering-saltstack](https://www.packtpub.com/networking-and-servers/mastering-saltstack)
- [https://www.packtpub.com/networking-and-servers/learning-saltstack](https://www.packtpub.com/networking-and-servers/learning-saltstack)
- [https://www.packtpub.com/networking-and-servers/salt-cookbook](https://www.packtpub.com/networking-and-servers/salt-cookbook)
- [https://search.packtpub.com/?query=saltstack&refinementList%5Breleased%5D%5B0%5D=Available](https://search.packtpub.com/?query=saltstack&refinementList%5Breleased%5D%5B0%5D=Available)

**Docker e Salt:**

- [https://medium.com/@timlwhite/the-simplest-way-to-learn-saltstack-cd9f5edbc967](https://medium.com/@timlwhite/the-simplest-way-to-learn-saltstack-cd9f5edbc967)
- [https://github.com/saltstack/docker-containers](https://github.com/saltstack/docker-containers)
- [https://hackernoon.com/creating-an-army-of-docker-containers-using-saltstack-boto3-cloudinit-on-aws-cfd048e9c116](https://hackernoon.com/creating-an-army-of-docker-containers-using-saltstack-boto3-cloudinit-on-aws-cfd048e9c116)
- [https://amplitude.com/blog/2016/03/03/deploying-docker-saltstack](https://amplitude.com/blog/2016/03/03/deploying-docker-saltstack)

**Jinja:**

- [http://jinja.pocoo.org/docs/2.10/templates/](http://jinja.pocoo.org/docs/2.10/templates/)
- [http://jinja.quantprogramming.com/](http://jinja.quantprogramming.com/)

**YAML:**

- [http://yaml-online-parser.appspot.com](http://yaml-online-parser.appspot.com/)
- [http://www.yamllint.com](http://www.yamllint.com/)

**Comparação entre Puppet, Ansible, Chef e Saltstack:**

- [https://www.tutorialspoint.com/saltstack/saltstack\_competitors.htm](https://www.tutorialspoint.com/saltstack/saltstack_competitors.htm)
- [https://www.infoworld.com/article/2609482/data-center-review-puppet-vs-chef-vs-ansible-vs-salt.html](https://www.infoworld.com/article/2609482/data-center-review-puppet-vs-chef-vs-ansible-vs-salt.html)
- [http://www.diva-portal.org/smash/get/diva2:1117279/FULLTEXT01.pdf](http://www.diva-portal.org/smash/get/diva2:1117279/FULLTEXT01.pdf)
- [http://www.diva-portal.org/smash/record.jsf?pid=diva2%3A1117279&dswid=9945](http://www.diva-portal.org/smash/record.jsf?pid=diva2%3A1117279&dswid=9945)
- [http://www.diva-portal.org/smash/record.jsf?pid=diva2%3A732615&dswid=-2929](http://www.diva-portal.org/smash/record.jsf?pid=diva2%3A732615&dswid=-2929)
- [https://resources.sei.cmu.edu/asset\_files/WhitePaper/2019\_019\_001\_539335.pdf](https://resources.sei.cmu.edu/asset_files/WhitePaper/2019_019_001_539335.pdf)
- [https://technology.hcs-company.com/a-short-comparison-of-ansible-chef-puppet-and-saltstack/](https://technology.hcs-company.com/a-short-comparison-of-ansible-chef-puppet-and-saltstack/)
- [https://www.quora.com/Whats-the-difference-between-Ansible-Puppet-Chef-and-SaltStack](https://www.quora.com/Whats-the-difference-between-Ansible-Puppet-Chef-and-SaltStack)
- {{< removido nome="Devops-Comparison-v3.pdf" >}}
- [http://www.diva-portal.org/smash/get/diva2:732615/FULLTEXT01.pdf](http://www.diva-portal.org/smash/get/diva2:732615/FULLTEXT01.pdf)
- [https://resources.sei.cmu.edu/asset\_files/WhitePaper/2019\_019\_001\_539335.pdf](https://resources.sei.cmu.edu/asset_files/WhitePaper/2019_019_001_539335.pdf)
- [https://en.wikipedia.org/wiki/Comparison\_of\_open-source\_configuration\_management\_software](https://en.wikipedia.org/wiki/Comparison_of_open-source_configuration_management_software)
- [https://www.infoworld.com/article/2609482/data-center-review-puppet-vs-chef-vs-ansible-vs-salt.html](https://www.infoworld.com/article/2609482/data-center-review-puppet-vs-chef-vs-ansible-vs-salt.html)
- [https://ieeexplore.ieee.org/abstract/document/8329890](https://ieeexplore.ieee.org/abstract/document/8329890)
- [https://ieeexplore.ieee.org/abstract/document/7950402](https://ieeexplore.ieee.org/abstract/document/7950402)
- [https://ieeexplore.ieee.org/abstract/document/6932958](https://ieeexplore.ieee.org/abstract/document/6932958)
