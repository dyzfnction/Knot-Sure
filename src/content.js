// content.js — tout le texte du webdoc, tiré du dossier de rendu (recherches documentaires).
// Une carte = { text, stat?, note, img?, src, app? }
//   text = le texte explicatif · stat = une ligne de chiffres ou une citation (facultative) · note = le bref constat
//   img  = photos scotchées à côté de la carte { src, alt, credit, href } (une ou plusieurs)
//   src  = les sources qui apparaissent quand on tire sur le fil de la carte [{ t, u }]
//   app  = (téléphone seulement) l'appli affichée sur l'écran pendant la carte
// Sur le site, aucune de ces parties n'a d'intitulé.
import imgNalbinding from './assets/img/refs/nalbinding.jpg'
import imgIrish from './assets/img/refs/irish-crochet.jpg'
import imgAfghan from './assets/img/refs/afghan-1981.jpg'
import imgGranny from './assets/img/refs/granny-square.jpg'
import imgCrochets from './assets/img/refs/crochets.jpg'
import imgGodey from './assets/img/godey-p174.jpg'
import imgFleisher from './assets/img/fleisher.jpg'
import imgP7 from './assets/img/gravures/planche-p7.jpg'
import imgP9 from './assets/img/gravures/planche-p9.jpg'
import imgP11 from './assets/img/gravures/planche-p11.jpg'

const WP = (f) => `https://commons.wikimedia.org/wiki/File:${f}`
const PLANCHE = 'Planche d’un manuel de crochet du XIXe siècle (source à préciser)'
const WIKI_CROCHET = { t: 'Wikipédia, « Crochet »', u: 'https://en.wikipedia.org/wiki/Crochet' }
const ENCYCLO = { t: 'Encyclopedia.com, « Crochet »', u: 'https://www.encyclopedia.com/literature-and-arts/language-linguistics-and-literary-terms/english-vocabulary-d/crochet' }
const HAPPY = { t: 'Burns et Van Der Meer, « Happy Hookers », 2021', u: 'https://ro.uow.edu.au/test2021/1825' }

export const CHAPTERS = [
  {
    id: 'crochet', label: 'Le crochet', sub: 'qu’est-ce que c’est ?', color: '#d98a86',
    cards: [
      {
        text: 'Le crochet, c’est une façon de créer à partir d’un simple fil de laine ou de coton et d’un petit outil en forme de crochet. On tire le fil pour former de petites boucles, les mailles, et on les enchaîne les unes aux autres jusqu’à obtenir un vêtement, un sac, un bonnet, une couverture ou une peluche. Son nom veut dire « petit croc » : un mot hérité des Vikings, <em>krókr</em>.',
        note: 'Et si l’on se trompe, il suffit de tirer sur le fil pour tout défaire.',
        img: { src: imgP7, alt: 'Gravure : chaînettes de mailles en l’air et maille serrée, avec le crochet', credit: PLANCHE },
        src: [WIKI_CROCHET, { t: 'Etymonline, « crochet »', u: 'https://www.etymonline.com/fr/word/crochet' }],
      },
      {
        text: 'Ce qui distingue le crochet, c’est son outil : un seul crochet, et des boucles qu’on enchaîne une à une. Le tricot, lui, se fait avec deux aiguilles et garde toute une rangée de mailles en attente. Le nålbinding, son ancêtre, passe des longueurs de fil dans les boucles avec une aiguille à chas. Le macramé fait des nœuds à la main, le tissage croise des fils sur un métier, et la broderie décore un tissu qui existe déjà.',
        note: 'Contrairement au tricot, le crochet ne peut pas être fait à la machine : chaque pièce crochetée est faite à la main.',
        src: [{ t: 'Kennesaw State University, « Following the pattern »', u: 'https://digitalhistories.kennesaw.edu/exhibits/show/alongyarn/followingthepattern' }],
      },
      {
        text: 'Pour se lancer, il faut peu de choses : un crochet (en aluminium, en bois, en bambou ou ergonomique, de 2 à 15 mm pour les tailles courantes), une pelote, des ciseaux, une aiguille à laine pour rentrer les fils à la fin, et des marqueurs pour repérer le début d’un tour. Tout commence par une chaînette de mailles en l’air. Ensuite, chaque maille est un peu plus haute que la précédente : maille serrée, demi-bride, bride, double bride.',
        note: 'La maille serrée, courte et dense, sert aux amigurumis. La bride, haute et aérée, est la maille du granny square.',
        img: { src: imgP9, alt: 'Gravure : demi-bride, bride et brides croisées', credit: PLANCHE },
        src: [
          { t: 'Clover, crochet Amour', u: 'https://clover-mfg.com/fr/topics/amour-crochet-hook' },
          { t: 'Lidia Crochet Tricot, tailles de crochets', u: 'https://lidiacrochettricot.com/en/product/clover-amour-ergonomic-crochet-hooks/' },
          { t: 'Fabrikable, le matériel du crochet', u: 'https://www.fabrikable.fr/materiel-conseils-crochet/' },
        ],
      },
    ],
  },
  {
    id: 'catalogue', label: 'Le catalogue', sub: 'son histoire', color: '#e0b52f',
    cards: [
      {
        text: 'Personne ne sait exactement où ni quand le crochet est né. L’historienne Lis Paludan avance trois pistes : l’Arabie, l’Amérique du Sud ou la Chine. Avant le XVIIIe siècle, en Inde, en Perse, en Turquie et en Chine, on brode avec une petite aiguille à crochet. Au XVIIIe siècle, cette « broderie au tambour » arrive en Europe, puis on se met à travailler le fil seul, « dans l’air ».',
        stat: 'Vers 6500 av. J.-C., le plus vieux fragment de nålbinding est retrouvé dans le désert de Judée. Du VIIIe au XIe siècle, les Vikings s’en servent pour leurs bonnets et leurs chaussettes.',
        note: 'Le crochet moderne naît à la fin du XVIIIe siècle, de gestes très anciens venus de plusieurs cultures.',
        img: { src: imgNalbinding, alt: 'Chaussons rouges en nålbinding', credit: 'Chaussons en nålbinding · Lorie Shaull, CC BY 2.0', href: WP('Red_nalbinding_slippers_with_Oslo_and_Finnish_stitch.jpg') },
        src: [WIKI_CROCHET],
      },
      {
        text: 'Au XIXe siècle, le crochet sert d’abord à gagner sa vie. Le crochet fin se développe pour imiter, à moindre coût, la dentelle réservée aux plus riches. Pendant la Grande Famine en Irlande, entre 1845 et 1852, la dentelle au crochet devient une source de revenus vitale pour des familles entières, au point que les hommes et les enfants s’y mettent aussi.',
        note: 'Quand l’argent manque, le crochet devient un métier.',
        img: { src: imgIrish, alt: 'Dentelle au crochet irlandais', credit: 'Dentelle d’Irlande · Wikimedia Commons, CC BY-SA 2.0', href: WP('Irish_crochet.jpg') },
        src: [{ t: 'History Ireland', u: 'https://historyireland.com/?p=29527' }],
      },
      {
        text: 'Le crochet sert aussi à soutenir les autres. En 1900, la reine Victoria crochète elle-même des écharpes pour les soldats de la guerre des Boers. Au début du XXe siècle, il entre dans toutes les maisons, sous forme de napperons, de nappes et de couvertures.',
        note: 'Gagne-pain, geste solidaire, décoration : le crochet change de rôle selon les besoins de l’époque.',
        src: [{ t: 'Wikipédia, « Queen’s Scarf »', u: 'https://en.wikipedia.org/wiki/Queen%27s_Scarf' }, ENCYCLO],
      },
      {
        text: 'Dans les années 1960-1970, le mouvement hippie remet le crochet à la mode, et le granny square devient son emblème. Puis, entre 1980 et 2000, les vêtements importés à bas prix rendent le fait main moins utile : le crochet quitte la tendance. Il faudra attendre Internet pour le voir revenir.',
        note: 'En deux siècles, le crochet n’a cessé d’entrer et de sortir de la mode. Il remonte quand on manque de quelque chose (d’argent, de vêtements, de liberté) et redescend quand le fait main paraît dépassé.',
        img: [
          { src: imgAfghan, alt: 'Couverture faite de 816 granny squares, 1981', credit: 'Couverture de 816 granny squares, 1981 · Tequask, CC BY-SA 4.0', href: WP('Afghan-Bert_and_Ernie.jpg') },
          { src: imgGranny, alt: 'Granny square écru bordé de bleu marine', credit: 'Granny square · Durova, CC BY-SA 4.0', href: WP('Granny_square.jpg') },
        ],
        src: [ENCYCLO],
      },
    ],
  },
  {
    id: 'scrapbook', label: 'Le scrapbook', sub: 'sa transmission', color: '#a3ad6a',
    cards: [
      {
        text: 'Au XIXe siècle, le crochet est plutôt une affaire de femmes. Avec l’industrialisation, celles des classes moyennes et aisées ont plus de temps libre, et on attend d’elles qu’elles l’occupent « utilement » à la maison. Mais toutes ne crochètent pas pour les mêmes raisons. Chez les plus riches, c’est un loisir qui montre son rang. Pour la classe moyenne, c’est une façon de fabriquer soi-même de la dentelle avec très peu de matériel. Pour les plus pauvres, c’est un métier.',
        note: 'Le même geste n’a pas le même sens selon le milieu social.',
        src: [
          { t: 'Library Company, The Hook Book, section 1', u: 'https://www.librarycompany.org/HookBook/Section1.pdf' },
          { t: 'Library Company, « Implements »', u: 'https://www.librarycompany.org/HookBook/Implements.pdf' },
          { t: 'Library Company, archive numérique', u: 'https://digital.librarycompany.org/islandora/object/Islandora:13753/datastream/PDF/download' },
        ],
      },
      {
        text: 'Dans tous les milieux, le crochet s’apprend surtout en famille, en regardant faire les femmes plus âgées. Les livres ne suffiraient pas : beaucoup de femmes, surtout dans les milieux populaires, ne savent pas lire. Le savoir passe donc par les yeux et par les mains.',
        note: 'Aujourd’hui encore, l’image de la grand-mère qui transmet reste très forte.',
        img: { src: imgP11, alt: 'Gravure : les étapes d’une bride croisée, montrées pas à pas', credit: PLANCHE },
        src: [
          { t: 'Digischool, « Alphabétiser les femmes »', u: 'https://digischool.fr/cours/alphabetiser-les-femmes-du-seizieme-siecle-a-nos-jours' },
          { t: 'Érudit, Material Culture Review, 2010', u: 'https://erudit.org/en/journals/mcr/2010-v72-mcr72/mcr72art03.pdf' },
        ],
      },
      {
        text: 'Pour celles qui savent lire, les livres et les revues prennent le relais, toujours pour un public féminin. Le plus ancien patron connu paraît en 1823 dans <em>Penélopé</em>, un mensuel néerlandais pour les femmes. Suivent les livres de Mlle Riego de la Branchardière (1846), les modèles du <em>Godey’s Lady’s Book</em> pour les Américaines (1872), puis l’<em>Encyclopédie des ouvrages de dames</em> de Thérèse de Dillmont, éditée avec DMC (1886) et traduite en 17 langues.',
        note: 'Au XXe siècle, les marques de fil publient leurs propres patrons pour vendre leur fil, comme Fleisher en 1917.',
        img: [
          { src: imgGodey, alt: 'Page du Godey’s Lady’s Book, août 1872 : une bottine de bébé au crochet', credit: 'Godey’s Lady’s Book, août 1872 · Internet Archive', href: 'https://archive.org/details/sim_godeys-magazine_1872-08_85_506' },
          { src: imgFleisher, alt: 'Couverture d’un livret de patrons Fleisher', credit: 'Fleisher, 1917 · HathiTrust', href: 'https://catalog.hathitrust.org/Record/100605350' },
        ],
        src: [
          { t: 'KB, « Penélopé »', u: 'https://collecties.kb.nl/en/collections/magazines/penelope-maandwerk-aan-het-vrouwelijk-geslacht-toegewijd' },
          { t: 'Riego de la Branchardière (Internet Archive)', u: 'https://archive.org/details/krl00376347' },
          { t: 'Godey’s Lady’s Book, août 1872 (Internet Archive)', u: 'https://archive.org/details/sim_godeys-magazine_1872-08_85_506' },
          { t: 'Wikipédia, « Thérèse de Dillmont »', u: 'https://en.wikipedia.org/wiki/Th%C3%A9r%C3%A8se_de_Dillmont' },
          { t: 'Fleisher, 1917 (HathiTrust)', u: 'https://catalog.hathitrust.org/Record/100605350' },
        ],
      },
      {
        text: 'Aujourd’hui, un patron existe sous deux formes, souvent réunies. Le texte décrit chaque rang avec des abréviations, par exemple « Rang 1 : 6 ms dans un cercle magique ». Le diagramme dessine le modèle maille par maille, avec un symbole pour chaque point. Ces grilles ne datent pas d’hier : Peter Quentel en publie dès 1527, et en 1826, Madame Celnart ajoute d’autres symboles à ses grilles. Les symboles de mailles d’aujourd’hui viennent plutôt du Japon, vers les années 1960.',
        note: 'Le nom d’une maille change d’un pays à l’autre (la maille serrée est un <em>single crochet</em> aux États-Unis, un <em>double crochet</em> au Royaume-Uni), mais son symbole reste le même : un diagramme se lit sans parler la langue.',
        src: [
          { t: 'Yarnspirations, lire un diagramme', u: 'https://www.yarnspirations.com/how-to-read-crochet-chart-symbols.html' },
          { t: 'Loopholes, l’histoire des grilles', u: 'https://loopholes.blog/2020/05/crochet-beads-charts/' },
          { t: 'Craftfoxes, les patrons japonais', u: 'https://www.craftfoxes.com/blog/tips-for-reading-japanese-crochet-patterns/print_preview' },
          { t: 'Ronique, les diagrammes au Japon', u: 'https://ronique.jp/en/?p=5219' },
          { t: 'Craft Yarn Council, symboles standardisés', u: 'https://www.craftyarncouncil.com/standards/crochet-chart-symbols' },
          { t: 'Knitty, des symboles qui varient', u: 'https://knitty.com/ISSUEss26/FEATss26GH.php' },
          { t: 'DMC, termes anglais et américains', u: 'https://www.dmc.com/technique-crochet-difference-british-american-terms' },
        ],
      },
    ],
  },
  {
    id: 'phone', label: 'Le téléphone', sub: 'Internet et les réseaux', color: '#e8a26b',
    cards: [
      {
        app: 'home',
        text: 'Aujourd’hui, le fil familial s’est en partie rompu : une enquête britannique menée auprès de 2 000 mères classe le crochet parmi les savoir-faire qu’elles ne transmettent presque plus à leurs enfants. Internet a pris le relais. D’abord avec les blogs et les forums, puis avec Ravelry, une plateforme dédiée au tricot et au crochet créée en 2007. Viennent ensuite les tutos sur YouTube, les idées sur Pinterest, les patrons vendus sur Etsy, puis Instagram et TikTok.',
        stat: 'En 2020, Ravelry comptait près de 9 millions d’inscrits.',
        note: 'On n’apprend plus forcément en famille, mais on apprend toujours en regardant faire : désormais, sur un écran.',
        src: [
          { t: 'HerFamily, enquête Addis Housewares, 2017', u: 'https://www.herfamily.ie/news/apparently-mums-arent-passing-proper-life-skills-kids-258711' },
          { t: 'Ravelry', u: 'https://www.ravelry.com/' },
          { t: 'Wikipédia, « Ravelry »', u: 'https://en.wikipedia.org/wiki/Ravelry' },
        ],
      },
      {
        app: 'pins',
        text: 'Dès 2014, le Craft Yarn Council relève que les crocheteurs et tricoteurs se servent d’Internet surtout pour trouver des patrons et des idées de projets, bien avant d’y acheter leur matériel. Depuis, les communautés en ligne servent aussi à apprendre, à partager ses créations et à demander de l’aide. Et les dépenses en ligne dépassent désormais celles en magasin dans la plupart des catégories.',
        stat: 'Trouver des patrons : 90 % · des idées de projets : 67 % · acheter fil et matériel : 42 %. YouTube est utilisé par 52 % d’entre eux.',
        note: 'Internet est devenu l’outil principal des crocheteurs et crocheteuses.',
        src: [
          { t: 'Craft Yarn Council, étude de 2014', u: 'https://www.craftyarncouncil.com/know.html' },
          { t: 'Leisure Studies, 2024', u: 'https://www.tandfonline.com/doi/full/10.1080/02614367.2024.2357793' },
          { t: 'Craft Industry Alliance, enquête 2025', u: 'https://craftindustryalliance.org/the-size-of-the-yarn-market-yarn-consumer-survey-results-2025/' },
        ],
      },
      {
        app: 'video',
        text: 'Puis arrive 2020. Pendant les confinements, des millions de personnes se retrouvent chez elles, avec du temps et le besoin de se calmer. Le crochet tombe à pic : il demande peu de matériel, les tutos sont à portée de clic, et il apaise. 83 % des crafteurs disent créer avec du fil pour réduire leur stress.',
        stat: 'Chez Hobbycraft, au Royaume-Uni, le crochet devient la première tendance émergente : +140 % de recherches sur le site en six mois. Sur LoveCrafts, le trafic des patrons de crochet bondit de 1 232 % entre mars et août 2020, par rapport à 2019. En France, les recherches « crochet » sur Google ont augmenté de 120 % depuis 2020.',
        note: 'C’est encore un manque, d’occupation cette fois, qui fait revenir le crochet.',
        src: [
          { t: 'PR Newswire, Craft Yarn Council, 2020', u: 'https://www.prnewswire.com/news-releases/home-crafting-is-rising-and-stress-is-decreasing-301178044.html' },
          { t: 'Yahoo Style UK, Hobbycraft, mai 2020', u: 'https://uk.style.yahoo.com/good-yarn-uk-coronavirus-lockdown-050012438.html' },
          { t: 'Business News Wales, LoveCrafts, septembre 2020', u: 'https://businessnewswales.com/lockdown-results-in-huge-revenue-growth-for-global-crafting-platform/' },
          { t: 'Google Trends France', u: 'https://trends.google.fr/trends/explore?date=2020-01-01%202026-11-20&geo=FR&q=crochet,tuto%20crochet,tricot' },
        ],
      },
      {
        app: 'video', // (le téléphone reste sur le tuto)
        text: 'En 2020, Harry Styles porte un cardigan patchwork de JW Anderson. Des milliers de fans le refont eux-mêmes au crochet et partagent leur version sur les réseaux. La marque finit par offrir le patron et un tuto, puis le Victoria and Albert Museum fait entrer le cardigan dans ses collections. L’année suivante, aux JO de Tokyo, le plongeur Tom Daley tricote et crochète dans les tribunes.',
        stat: 'Dans la semaine qui suit, les recherches de mailles au crochet bondissent de 89 % sur Lyst.',
        note: 'Le luxe suit : Chloé, Bottega Veneta, JW Anderson et Marni intègrent le crochet à leurs collections.',
        src: [
          { t: 'Victoria and Albert Museum, le cardigan', u: 'https://collections.vam.ac.uk/item/O1570456/cardigan' },
          { t: 'Stylist, août 2021', u: 'https://stylist.co.uk/fashion/best-crochet-skirt-fashion-harry-styles-ella-emhoff/558480' },
          { t: 'Harper’s Bazaar Singapore', u: 'https://www.harpersbazaar.com.sg/fashion/crochet-has-officially-shed-its-coachella-associations' },
          { t: 'Marie Claire, la tendance crochet', u: 'https://marieclaire.com/fashion/crochet-trend' },
        ],
      },
      {
        app: 'video',
        text: 'Cette vague s’appuie aussi sur des esthétiques nées sur Internet. Le cottagecore idéalise la vie lente, le craftcore célèbre tout ce qui est fait main, et le style whimsy mise sur des pièces colorées et fantaisistes. Sur TikTok, certains associent même le crochet à des univers gothiques ou sorcières, jusqu’au « whimsigoth ». Selon Mintel, les crafteurs américains sont surtout des femmes de la génération Z et des millennials, qui trouvent leurs idées sur les réseaux. Certaines revendiquent même leur « Grandma Era ».',
        stat: 'Le crochet reste pourtant très féminin : dans l’étude Happy Hookers, 99,1 % des personnes interrogées sont des femmes.',
        note: 'Celles et ceux qui crochètent aujourd’hui ne ressemblent plus à l’image de la grand-mère avec sa pelote.',
        src: [
          { t: 'NewsBytes, le cottagecore', u: 'https://www.newsbytesapp.com/news/lifestyle/fashion-comeback-lacework-crochet/story' },
          { t: 'Nylon, le craftcore', u: 'https://www.nylon.com/fashion/craftcore-fashion-trend-2020' },
          { t: 'Stylus, le whimsy', u: 'https://stylus.com/pop-culture-media/decoding-internet-cores-whimsy-twee' },
          { t: 'Her Campus, le crochet sur TikTok', u: 'https://www.hercampus.com/style/crochet-tiktok/' },
          { t: 'Who What Wear, le whimsigoth', u: 'https://www.whowhatwear.com/whimsigoth-aesthetic' },
          { t: 'Mintel, 2025', u: 'https://store.mintel.com/report/us-arts-and-crafts-consumer-market-report-2025' },
          { t: 'RTBF, la « Grandma Era »', u: 'https://www.rtbf.be/article/grandma-era-quand-la-gen-z-se-passionne-pour-les-hobbies-des-retraites-11462860' },
          HAPPY,
        ],
      },
    ],
  },
  {
    id: 'pelote', label: 'La pelote', sub: 'ce qui donne envie, ce qui retient', color: '#c97a6a',
    cards: [
      {
        text: 'Si l’on crochète, c’est d’abord pour se faire du bien. L’étude Happy Hookers a interrogé 8 391 personnes dans 87 pays : les raisons les plus citées sont créer, se détendre, et la satisfaction d’avoir fini quelque chose de ses mains.',
        stat: 'Créativité : 82 % · détente : 79 % · sentiment d’accomplissement : 75 %. Environ 9 personnes sur 10 disent se sentir plus calmes après avoir crocheté.',
        note: 'Créer, se détendre, être fier·e de soi : on crochète d’abord pour le plaisir.',
        src: [HAPPY, { t: 'Happy Hookers, résumé (PubMed)', u: 'https://pubmed.ncbi.nlm.nih.gov/32245337/' }],
      },
      {
        text: 'Le soin s’en sert depuis longtemps. L’ergothérapie est née à l’époque du mouvement Arts and Crafts, et les travaux manuels font toujours partie de ses outils. En France, une infirmière du centre hospitalier spécialisé de la Savoie anime un atelier tricot avec des patients, trois fois par semaine. En EHPAD, des ateliers tricot et crochet créent du lien entre les résidents. Au Royaume-Uni, le NHS pratique la « prescription sociale » : une personne isolée peut être orientée vers un groupe de tricot ou de crochet.',
        stat: 'À Göteborg, des tricoteurs vivant avec des troubles psychiques expliquent que cette activité les apaise, leur donne une identité et structure leurs journées.',
        note: 'Le fil devient un outil de soin et de lien.',
        src: [
          { t: 'L’ergothérapie et les activités manuelles (PMC)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11830576/' },
          { t: 'Santé mentale, l’atelier du CHS de la Savoie', u: 'https://www.santementale.fr/2018/12/tree-co-tricoter-ensemble-et-decorer-le-jardin-de-l-hopital/' },
          { t: 'Semaine bleue, des ateliers en EHPAD', u: 'https://semaine-bleue.org/public/evenements/2257/3657/documents/Projet-Art-en-Cedres-(semaine-bleue)_68625964511ff.pdf' },
          { t: 'Université d’East Anglia, la prescription sociale', u: 'https://ueaeprints.uea.ac.uk/92861/1/porter_et_al_2023_we_care_but_we_re_not_carers_perceptions_and_experiences_of_social_prescribing_in_a_uk_national.pdf' },
          { t: 'Université de Göteborg', u: 'https://www.gu.se/en/news/knitting-brings-calmness-and-structure-to-the-lives-of-people-with-mental-illness' },
        ],
      },
      {
        text: 'Une revue de 2024 conclut que les travaux d’aiguille, crochet compris, ont un effet très positif sur la santé mentale. Mais il faut nuancer. Des chercheurs danois ont comparé 19 études : selon eux, les activités manuelles peuvent faire du bien, mais rien n’est vraiment prouvé. En Angleterre, une étude sur 7 182 adultes montre que les gens qui font du fait main sont un peu plus satisfaits de leur vie, sans qu’on sache si c’est vraiment grâce à l’activité.',
        note: 'Le calme ressenti peut aussi venir d’ailleurs : du temps pris pour soi, ou des personnes avec qui l’on crochète. Le crochet n’apaise pas tout le monde de la même manière.',
        src: [
          { t: 'Issues in Mental Health Nursing, 2024', u: 'https://www.tandfonline.com/doi/10.1080/01612840.2024.2364228' },
          { t: 'Université du Danemark du Sud, 19 études', u: 'https://portal.findresearcher.sdu.dk/da/publications/the-effects-of-crafts-based-interventions-on-mental-health-and-we/' },
          { t: 'Frontiers in Public Health, 7 182 adultes', u: 'https://pubmed.ncbi.nlm.nih.gov/39220449/' },
        ],
      },
      {
        text: 'Chaque fibre a son caractère. La laine, la toison du mouton, est chaude et élastique, mais elle peut gratter, et feutrer si on la lave mal. Le mérinos et l’alpaga sont très doux et très chauds, mais plus chers. Le coton et le lin, des fibres végétales, sont frais et résistent au lavage, mais ils sont peu élastiques. L’acrylique, une fibre synthétique, ne coûte pas cher et se lave facilement, mais il est parfois rêche. Les mélanges combinent les qualités et baissent le prix, avec un rendu moins naturel.',
        stat: '50 g de laine française Fonty : 7,40 € · 50 g d’alpaga DROPS Air : 5,60 € · 100 g de mélange chez Action : 2,29 €',
        note: 'Le même point ne rendra jamais pareil d’une fibre à l’autre.',
        src: [
          { t: 'Crochet Spot, les différentes fibres', u: 'https://www.crochetspot.com/the-different-types-of-yarn-fibers/' },
          { t: 'Fonty Ambiance (C’est du joly)', u: 'https://www.cestdujoly.be/en/products/fonty-ambiance-plusieurs-coloris-prix-pour-1-pelote-100-laine' },
          { t: 'DROPS, liste de prix', u: 'https://www.garnstudio.com/pricelist.php?cid=8' },
          { t: 'Action, pelote Alison Mae', u: 'https://www.action.com/fr-be/p/3205893/pelote-de-laine-coloree-alison-mae/' },
        ],
      },
      {
        text: 'Se lancer coûte peu : un crochet ergonomique coûte entre 9 et 12 €, et un set de neuf, environ 14 €. Mais l’écart devient frappant à l’échelle d’un vêtement. Pour un pull taille 42 en laine épaisse, il faut environ une douzaine de pelotes de 50 g.',
        stat: 'Un pull : environ 14 € en premier prix, environ 89 € en laine française, soit six fois plus. Les 25-34 ans, ceux qui dépensent le plus pour leurs loisirs, y consacrent en moyenne 86 € par mois.',
        note: 'Un seul pull en belle laine représente donc un mois de budget loisirs. Une erreur de fil ou de couleur se rattrape, mais elle coûte cher.',
        img: { src: imgCrochets, alt: 'Crochets ergonomiques de toutes les couleurs et de plusieurs tailles', credit: 'Crochets ergonomiques · 999real, CC0', href: WP('Nice_many_colors_crochet_hooks_2.jpg') },
        src: [
          { t: 'Lilleliis, Clover Amour', u: 'https://www.lilleliis.com/product/ergonomic-crochet-hook-clover-amour/' },
          { t: 'Bol.com, set de crochets ergonomiques', u: 'https://www.bol.com/be/fr/p/crochet-ergonomique-creotime-orange-4-mm-13-3-cm/9200000089143468/' },
          { t: 'Happywool, quantité de laine pour un pull', u: 'https://www.happywool.com/p/pingo-mylaine-p-070019.html' },
          { t: 'CB News, sondage OpinionWay pour Wecandoo, 2024', u: 'https://www.cbnews.fr/node/86378' },
        ],
      },
      {
        text: 'Reste le moment d’avant la première maille : choisir. Sur Internet, l’information est éparpillée, et il faut souvent comparer plusieurs sites, tutos et forums pour trouver la bonne technique et le bon matériel. Choisir son fil, son crochet et sa technique peut vite devenir compliqué, surtout quand on débute ou qu’on vise un résultat précis.',
        note: 'Ce qui freine, ce n’est donc pas le geste, mais ce choix. Et comme on crochète pour le plaisir de créer, un rendu raté touche directement à ce qui motive la pratique.',
        src: [{ t: 'Ravelry', u: 'https://www.ravelry.com/' }],
      },
    ],
  },
]

// Frise : toutes les dates, dans l'ordre chronologique. card = [chapitre, carte] (index à partir de 0).
// Les mailles qui mènent à une date se crochètent quand on lit sa carte.
export const TIMELINE = [
  { y: 'v. 6500 av. J.-C.', t: 'Le plus vieux fragment de nålbinding', card: [1, 0] },
  { y: 'VIIIe-XIe s.', t: 'Les Vikings et le nålbinding', card: [1, 0] },
  { y: 'Avant le XVIIIe s.', t: 'La broderie à l’aiguille à crochet, en Asie', card: [1, 0] },
  { y: '1527', t: 'Les premières grilles (Peter Quentel)', card: [2, 3] },
  { y: 'XVIIIe s.', t: 'La « broderie au tambour » arrive en Europe', card: [1, 0] },
  { y: 'Fin XVIIIe s.', t: 'Le crochet moderne, « dans l’air »', card: [1, 0] },
  { y: 'XIXe s.', t: 'Le crochet fin imite la dentelle', card: [1, 1] },
  { y: '1823', t: 'Le plus ancien patron connu', card: [2, 2] },
  { y: '1826', t: 'Des symboles dans les grilles (Madame Celnart)', card: [2, 3] },
  { y: '1845-1852', t: 'La Grande Famine en Irlande', card: [1, 1] },
  { y: '1846', t: 'Les livres de Mlle Riego', card: [2, 2] },
  { y: '1872', t: 'Le Godey’s Lady’s Book', card: [2, 2] },
  { y: '1886', t: 'L’encyclopédie de Thérèse de Dillmont', card: [2, 2] },
  { y: '1900', t: 'Les écharpes de la reine Victoria', card: [1, 2] },
  { y: 'Début XXe s.', t: 'Napperons, nappes, couvertures', card: [1, 2] },
  { y: '1917', t: 'Les patrons des marques de fil', card: [2, 2] },
  { y: 'v. 1960', t: 'Les symboles de mailles japonais', card: [2, 3] },
  { y: '1960-1970', t: 'Le mouvement hippie et le granny square', card: [1, 3] },
  { y: '1980-2000', t: 'Le crochet quitte la tendance', card: [1, 3] },
  { y: '2007', t: 'Ravelry', card: [3, 0] },
  { y: '2014', t: 'Internet, outil n° 1', card: [3, 1] },
  { y: '2020', t: 'Les confinements, le cardigan patchwork', card: [3, 2] },
  { y: '2021', t: 'Tom Daley aux JO de Tokyo', card: [3, 3] },
]

// Lexique : le premier de ces mots dans chaque carte est souligné, sa définition s'affiche au survol.
export const LEXIQUE = [
  { re: 'mailles?', d: 'Une boucle de fil : l’unité de base du crochet.' },
  { re: 'patrons?', d: 'Les explications d’un modèle, pas à pas.' },
  { re: 'grilles?', d: 'Le même modèle dessiné avec des symboles.' },
  { re: 'pelotes?', d: 'Le fil enroulé en boule, prêt à être crocheté.' },
  { re: 'amigurumis?', d: 'Une petite peluche crochetée, venue du Japon.' },
  { re: 'granny squares?', d: 'Un carré de couleurs crocheté en rond.' },
  { re: 'rangs?', d: 'On crochète en rangs (aller-retour) ou en tours (en rond).' },
]

export const ABOUT = {
  title: 'À propos',
  html: `
    <p class="hello">Hello ^^</p>
    <p>Je m’appelle Stella, je suis étudiante en web design et vous vous trouvez actuellement sur mon web documentaire : un support qui me permet de présenter mes recherches autour de mon sujet de PFE, le crochet.</p>
    <p>Ce qui m’attire dans le crochet, c’est qu’on part d’une idée qu’on a en tête ou d’une inspiration, et qu’on finit avec quelque chose qu’on peut tenir entre ses doigts.</p>
    <h3>Pourquoi « Knot Sure? »</h3>
    <p><em>Knot</em> veut dire « nœud » et se prononce comme <em>not</em> en anglais : on peut donc lire « Not sure? », ce qui équivaut à « Pas sûr·e ? » en français. Un naming qui fait écho à la problématique de mon PFE.</p>
    <p>Aussi, les initiales K et S sont celles de mon nom et de mon prénom. C’est une manière discrète de signer mon travail :)</p>
    <h3>Usage de l’IA</h3>
    <p>J’ai conçu ce webdoc à partir de mes recherches, de mes croquis et avec l’aide de l’intelligence artificielle Claude (claude.ai).</p>
    <p>L’IA est surtout intervenue sur le code, étant donné que je n’ai pas eu le temps de me former aux outils utilisés (la librairie 3D Three.js et l’outil de développement Vite), et sur la reformulation de mes phrases.</p>`,
}

// La vidéo du téléphone (lecteur officiel YouTube, sans cookies, démarre sans le son)
export const TUTO = { id: 'qpYAyn68Zjg', title: 'Guide - Débuter le crochet (pour les nuls)', author: 'Soulmate_crochet', url: 'https://www.youtube.com/watch?v=qpYAyn68Zjg' }