// Everything personal shown on the profile lives here. Edit this file, then run
// `npm run render` (offline) or `npm run generate` (fresh data) to rebuild the SVGs.
//
// Rule of thumb: only list what is true today. Mark things you are still
// learning as `learning: true` — they render with a dashed outline.

export const profile = {
  name: 'Emanuel Benetti',
  handle: 'emanuel',
  tagline: 'Learning how things are built, and how they break.',

  // Neofetch-style card. Values may be strings or arrays (joined with ", ").
  info: [
    ['Role', 'student · aspiring developer'],
    ['Focus', 'web development & cybersecurity'],
    ['Stack.Frontend', ['html', 'css', 'javascript']],
    ['Stack.Backend', 'node.js (learning)'],
    ['Stack.Scripting', 'javascript · exploring bash, powershell'],
    ['Stack.Security', ['linux', 'networking fundamentals', 'basic osint', 'labs']],
    ['Environment', ['windows 11', 'vs code', 'git & github', 'node.js']],
    ['Lab', 'kali linux, in a lab environment'],
    ['Interests', ['cybersecurity', 'web development', 'linux', 'networking', 'osint', 'software engineering', 'building projects']],
  ],

  // Typing animation at the bottom of the card (cycles in order).
  phrases: [
    'Learning how things are built, and how they break.',
    'Exploring web development and cybersecurity.',
    'Building projects. Breaking things. Learning why.',
    'Understanding systems, one layer at a time.',
    'Currently learning. Always building.',
  ],

  // Stack tiles, in display order. `icon` is a Simple Icons key or a built-in glyph.
  stack: [
    { label: 'HTML', icon: 'html5', color: '#E34F26' },
    { label: 'CSS', icon: 'css3', color: '#2a8ae0' },
    { label: 'JavaScript', icon: 'javascript', color: '#F7DF1E' },
    { label: 'Node.js', icon: 'nodedotjs', color: '#5FA04E', learning: true },
    { label: 'Bash', icon: 'gnubash', color: '#4EAA25', learning: true },
    { label: 'PowerShell', icon: 'prompt', color: '#5391FE', learning: true },
    { label: 'Linux', icon: 'linux', color: '#FCC624', learning: true },
    { label: 'Kali (lab)', icon: 'kalilinux', color: '#3b8be6', learning: true },
    { label: 'Windows 11', icon: 'windows', color: '#4c9aff' },
    { label: 'VS Code', icon: 'editor', color: '#3ea6f0' },
    { label: 'Git', icon: 'git', color: '#F05032' },
    { label: 'GitHub', icon: 'github', color: '#e3e5e8' },
  ],

  socials: {
    github: 'https://github.com/emanuel-benetti',
    instagram: 'https://www.instagram.com/emanuelzinnx_/',
    discord: 'https://discord.com/users/1120799417625235487',
  },
};

// ASCII rendering (generated once, offline) of "I come in peace" by Prasan
// Shrestha, https://commons.wikimedia.org/wiki/File:I_come_in_peace.jpg
// licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
// This ASCII adaptation is shared under the same licence; credit is in the README.
// Only the generated text is stored here, not the photo.
// Characters from dark to bright; the card also uses this order to set each
// character's brightness, so tones survive at small sizes.
export const ASCII_RAMP = ' .,:;i1tfLCG08@';
export const ASCII_ART = [
  "",
  "",
  "     1:",
  "    1;1;",
  "     ii;i11:",
  "      tftttfCfi                                                             ,;ii11;",
  "      ;ftfffCC08C1,                                                    :1fLCLLfft:",
  "        iffLLCCG0@8Gt:                                            ,ifG888GGLftt1",
  "       i:,;ttCGG0G08@@0f:                                     ;tC8@@@80GCttffLf:",
  "        tGCftfLG808888@@@8Ct:                           ,;1fG@@@@88000CLCCCL1;",
  "          ,;tCGG88@888@@@@@@@@GCGL;              ,ittL08@@@@@@8888880G0Cft11t1",
  "        ,;,   ,,1GLL888@@@@@@@@@@@@@01       ;LG0888@@@@8@@@@8888@@@@08GGGCf;",
  "         iC8@88800GG800888@@@@8888@@@@L     C@0GGGG00008888880080LLL;;;.",
  "             ;itfG888888888@@88880008@@;   88CfCGGG0G008880000000GGGCCCCCLf,",
  "           ,111tfC0G0008888@@@800088@@@Li;G@GCLCGGG008888800080080GCCfft1;",
  "            1CGG0008888888@@@88@@@@@@@@@@@880CCC000088888888880000GCft1;",
  "              :1fCG0888@@888@@@@@88@@@fGGCt88LLCG000088888888800000GGCt;",
  "              ;C0@@@888888@@@88888@@@8GCL1tC0CLLLCG0008@88888880080Gt",
  "                 iC0008@@@80088888@80GCf:,11tLffLCCG00GG88@@80880fti,",
  "                    L@80080088@88880GLt1i:111fftfLLCCGGGGGGG8@Lt:",
  "                     C88808@8800G80GCLf111111ttttttfLLLCGGCL::",
  "                     ,0808@80GCG080GCLftt11111tffffffLCLLCG1",
  "                      ;@880GCGG8@8GGCCLftt1111tLLLLLffLLLCi",
  "                       080GCG08@@8GGGCCLft1111tLLLCLLLfLGi",
  "                       i@0G008@@@0GCCCCf111111fCCCCCLLGf:",
  "                         f@8@@@0,t8CLCLt11111t1fGGGG0L;",
  "                  ,::;;i;L88@@8LiC0CffLti1i11t: ;fL1;,",
  "                C008888880G00GGG080Lt11iiii1tt1i::,",
  "                10CGGGGGGG0GG08800Gf1;;i;;;i1tfLGGCLti:",
  "                 fG0GGGGGG0008@800GL;:iii;,,1tffLLCGG00GLti:",
  "                 ,ifG0GG00000@80G0Cf; :11, itffLLCCCCCGG00880Ct",
  "                   tGGG00000800G08Ltt,:ft;;ttffLCCGGGGGGGCCG00G,",
  "                   ;G0000080LCG00CfCGffCLLLLffLCGGGGG0000GfLL:",
  "                   i@800880008GCCLG0CLCGCCLLLLLC0000GGGGCi::",
  "                    :f0800088fifCG0GCCGGGCLLLGGCG0G000GLi",
  "                     .8000880LL00G0GCGGGCLLLGG00LGGC0008t",
  "                      t0800G0@@0G0CLC00GCLCGGL000G0CG08@C",
  "                        t0G0880G8CfC80G0fL000LLGfiftGGfi",
  "                        L80880G00GG0@it0:f0000Li,",
  "                        ;G080G08888@G LG tGG000L",
  "                          ,fG08fiCCL, GC ;00080i",
  "                             ,,      ,8L  :iii,",
  "                                      i;",
  "",
  ""
];
