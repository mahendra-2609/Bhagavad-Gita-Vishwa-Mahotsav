// The Gita's chapters and the eighteen participating countries.
export const chapters = [
  ['अर्जुनविषादयोग', 'Arjuna Vishada Yoga', 47, 'Arjuna’s sorrow', 'Arjuna looks across the field, sees his own people, and puts down his bow.'],
  ['साङ्ख्ययोग', 'Sankhya Yoga', 72, 'The undying self', 'The body changes and ends. The one who lives in it does not.'],
  ['कर्मयोग', 'Karma Yoga', 43, 'The way of action', 'Nobody can stop acting, so act without selfishness.'],
  ['ज्ञानकर्मसंन्यासयोग', 'Jnana Karma Sanyasa Yoga', 42, 'Knowledge in action', 'Krishna tells why he returns to the world, age after age.'],
  ['कर्मसंन्यासयोग', 'Karma Sanyasa Yoga', 29, 'Letting go within', 'Work in the world and stay untouched, like a lotus leaf in water.'],
  ['आत्मसंयमयोग', 'Atma Samyama Yoga', 47, 'The steady mind', 'The mind is restless as wind. Practice and detachment bring it home.'],
  ['ज्ञानविज्ञानयोग', 'Jnana Vijnana Yoga', 30, 'Knowing and living it', 'Everything rests on the divine, like pearls on a thread.'],
  ['अक्षरब्रह्मयोग', 'Akshara Brahma Yoga', 28, 'The imperishable', 'What you hold in mind at the last moment shapes where you go.'],
  ['राजविद्याराजगुह्ययोग', 'Raja Vidya Raja Guhya Yoga', 34, 'The royal secret', 'A leaf, a flower, a fruit, some water: offered with love, it is accepted.'],
  ['विभूतियोग', 'Vibhuti Yoga', 42, 'Splendour everywhere', 'Among mountains, rivers, seasons and letters, Krishna names where to see him.'],
  ['विश्वरूपदर्शनयोग', 'Vishwaroopa Darshana Yoga', 55, 'The universal form', 'Arjuna is given divine sight and sees all of creation in one body.'],
  ['भक्तियोग', 'Bhakti Yoga', 20, 'The way of love', 'The friend of all beings, free of ego and patient, is dear to Krishna.'],
  ['क्षेत्रक्षेत्रज्ञविभागयोग', 'Kshetra Kshetrajna Vibhaga Yoga', 34, 'The field and its knower', 'The body is the field. Someone within is watching it.'],
  ['गुणत्रयविभागयोग', 'Gunatraya Vibhaga Yoga', 27, 'The three qualities', 'Clarity, passion and inertia bind everyone. They can be crossed.'],
  ['पुरुषोत्तमयोग', 'Purushottama Yoga', 20, 'The highest person', 'The world is an upside-down tree, with its roots above.'],
  ['दैवासुरसम्पद्विभागयोग', 'Daivasura Sampad Vibhaga Yoga', 24, 'Two natures', 'Fearlessness and truth on one side, arrogance and anger on the other.'],
  ['श्रद्धात्रयविभागयोग', 'Shraddhatraya Vibhaga Yoga', 28, 'Three kinds of faith', 'People become what they put their faith in.'],
  ['मोक्षसंन्यासयोग', 'Moksha Sanyasa Yoga', 78, 'Freedom', 'Think it over fully, Krishna says, then do as you wish. Arjuna picks up his bow.']
].map(([s, t, v, e, d]) => ({ s, t, v, e, d }));
// Longitude and latitude of each lamp, and the languages the organisers list for the country.
export const countries = [['India', 78.5, 17.4, 'Hindi, English'], ['USA', -98, 39, 'English'], ['Canada', -100, 54, 'English, French'], ['Brazil', -51, -12, 'Portuguese'], ['South Africa', 25, -29, 'English, Afrikaans, Zulu, Xhosa and more'], ['United Kingdom', -1.5, 53, 'English'], ['Ireland', -8, 53, 'English, Irish'], ['France', 2.5, 47, 'French'], ['Germany', 10.5, 51, 'German'], ['Italy', 12.5, 42.5, 'Italian'], ['Spain', -4, 40, 'Spanish'], ['Netherlands', 5.3, 52.2, 'Dutch'], ['Russia', 60, 58, 'Russian'], ['China', 104, 35, 'Mandarin Chinese'], ['Japan', 138, 36, 'Japanese, English'], ['UAE', 54.5, 24, 'Arabic, English'], ['Australia', 134, -25, 'English'], ['New Zealand', 172, -42, 'English, Māori']].map(([n, lo, la, l]) => ({ n, at: [lo, la], l }));

// One verse for each chapter: the line in Sanskrit, its place, and a plain translation. The sculpture on the page comes from this verse.
const verses = [
  ['विसृज्य सशरं चापं शोकसंविग्नमानसः', '1.47', 'He cast aside his bow and arrows, his mind overcome with grief.', 'The bow, laid down'],
  ['न हन्यते हन्यमाने शरीरे', '2.20', 'It is not slain when the body is slain.', 'The flame within the clay'],
  ['तस्मादसक्तः सततं कार्यं कर्म समाचर', '3.19', 'So do the work that must be done, always, without attachment.', 'The wheel that keeps turning'],
  ['तस्मादज्ञानसम्भूतं हृत्स्थं ज्ञानासिनात्मनः', '4.42', 'With the sword of knowledge, cut the doubt that ignorance has placed in your heart.', 'The sword of knowledge'],
  ['लिप्यते न स पापेन पद्मपत्रमिवाम्भसा', '5.10', 'Wrong does not cling to him, as water does not cling to a lotus leaf.', 'The lotus leaf'],
  ['यथा दीपो निवातस्थो नेङ्गते सोपमा स्मृता', '6.19', 'Like a lamp in a windless place, which does not flicker.', 'The lamp without wind'],
  ['मयि सर्वमिदं प्रोतं सूत्रे मणिगणा इव', '7.7', 'All this is strung on me, like pearls on a thread.', 'Pearls on one thread'],
  ['ओमित्येकाक्षरं ब्रह्म व्याहरन्मामनुस्मरन्', '8.13', 'Uttering Om, the one syllable, and remembering me.', 'Om, the one syllable'],
  ['पत्रं पुष्पं फलं तोयं यो मे भक्त्या प्रयच्छति', '9.26', 'Whoever offers me, with devotion, a leaf, a flower, a fruit or water.', 'Leaf, flower, fruit, water'],
  ['ऐरावतं गजेन्द्राणां नराणां च नराधिपम्', '10.27', 'Among great elephants I am Airavata, and among people, the king.', 'Airavata'],
  ['किरीटिनं गदिनं चक्रिणं च', '11.17', 'I see you crowned, bearing the mace and the discus.', 'The discus'],
  ['अद्वेष्टा सर्वभूतानां मैत्रः करुण एव च', '12.13', 'One who hates no being, who is friendly and kind.', 'The flute and the feather'],
  ['इदं शरीरं कौन्तेय क्षेत्रमित्यभिधीयते', '13.1', 'This body, son of Kunti, is called the field.', 'The field'],
  ['सत्त्वं रजस्तम इति गुणाः प्रकृतिसम्भवाः', '14.5', 'Clarity, passion and inertia: the qualities born of nature.', 'Three strands, one rope'],
  ['ऊर्ध्वमूलमधःशाखमश्वत्थं प्राहुरव्ययम्', '15.1', 'They speak of an eternal ashvattha tree, its roots above and branches below.', 'The upside-down tree'],
  ['अभयं सत्त्वसंशुद्धिर्ज्ञानयोगव्यवस्थितिः', '16.1', 'Fearlessness, purity of heart, steadiness in knowledge.', 'Two faces of one person'],
  ['श्रद्धामयोऽयं पुरुषो यो यच्छ्रद्धः स एव सः', '17.3', 'A person is made of faith. As the faith is, so is the person.', 'Three flames'],
  ['नष्टो मोहः स्मृतिर्लब्धा त्वत्प्रसादान्मयाच्युत', '18.73', 'My confusion is gone. By your grace, Achyuta, I remember.', 'The bow, raised again']];
chapters.forEach((c, i) => { [c.sa, c.at, c.tr, c.ob] = verses[i]; });
// The colour field behind each chapter's name in the list.
export const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-');
