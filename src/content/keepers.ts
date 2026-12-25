import { arsenal } from './arsenal'
import { regalia } from './regalia'
import type { Effects, GameEvent, StatKey } from '../schemas/content'

/** Someone who stopped ageing when a splinter of the missing day found them. */
export interface Keeper {
  itemId: string
  name: string
  stat: StatKey
  power: number
  /** The first card, and the card for a later life in the same world. */
  meeting: string
  again: string
  /** What they say about the hour they hold. */
  hour: string
  /** The bargain goes your way, or it does not. */
  accepts: string
  refuses: string
  /** You win the fight, or they do. */
  falls: string
  wins: string
}

const cast: Omit<Keeper, 'power'>[] = [
  {
    itemId: 'world_sword', name: 'Ansa Dell', stat: 'cha',
    meeting: "A woman is lighting street lamps at noon. The sword on her back is brighter than any of them. \"I'll trade it,\" she says, \"for a morning you wasted. Describe it properly.\"",
    again: "The lamps are lit and it is barely lunch. Ansa Dell squints at you. \"You had a different face last time. The same bad posture, though.\"",
    hour: "\"It's a dawn,\" Ansa says. \"The first one of a day that never came. The rest of that day is under the world, down a stair with no bottom.\"",
    accepts: "You tell her about a morning you slept through. She laughs until she cries, then hands you the sunrise. A grey hair appears. She is delighted.",
    refuses: "\"That morning sounds lovely,\" Ansa says. \"You didn't waste it at all.\" She keeps the sword and lights another lamp.",
    falls: "The sunrise leaves her hand and warms yours. Behind her, one by one, the lamps go out.",
    wins: "It is noon. Then, very briefly, it is dawn, and you are lying in it.",
  },
  {
    itemId: 'world_dagger', name: 'Old Pim', stat: 'luk',
    meeting: "A tailor stops you in the road and tuts at your sleeve. His needle is a dagger. \"Stand still,\" says Old Pim. \"I take payment in true measurements. Nobody ever gives me one.\"",
    again: "\"Forty across the shoulders,\" says Old Pim, without looking up. \"It was thirty-eight, last life. I never forget a customer.\"",
    hour: "\"A button came off,\" Pim says. \"That's my whole minute. The coat it fell from is hanging somewhere down the endless stairs.\"",
    accepts: "He measures your pride and you do not argue with the number. Pim ties off his thread. \"That'll do,\" he says, and his hands begin to shake like an old man's.",
    refuses: "\"You breathed in,\" says Pim. Everybody does. He folds up his tape and his fortune with it.",
    falls: "The needle drops. Somewhere a button, loose for centuries, finally hits the floor.",
    wins: "He never seems to hurry. When he has finished, you have been taken in at the waist and the ribs.",
  },
  {
    itemId: 'world_grimoire', name: 'Sister Vellum', stat: 'mag',
    meeting: "The library has one librarian, one chair and one book. \"It's blank,\" says Sister Vellum. \"I'd swap it for a page you're ashamed of. I am very short of reading.\"",
    again: "Sister Vellum has kept your place with a ribbon. \"You're a sequel,\" she says. \"I had hoped you would be.\"",
    hour: "\"Nobody wrote this hour down,\" she whispers, \"because it hasn't happened. The other volumes are shelved below. Follow the stairs and don't expect a landing.\"",
    accepts: "She reads your page twice and does not look up. Then she gives you the blank book and goes to find her spectacles. She has not needed them in six hundred years.",
    refuses: "\"Everyone is ashamed of that,\" says Sister Vellum kindly. She stamps your hand and shows you the door.",
    falls: "The book closes on its own. Sister Vellum sits in the one chair and asks you, politely, to keep your voice down.",
    wins: "She turns a page. You are not on it.",
  },
  {
    itemId: 'world_hammer', name: 'Dunmar Holt', stat: 'str',
    meeting: "There used to be a hill here. A very large man sits where it was, looking sorry. \"I got carried away,\" says Dunmar Holt. \"Beat me at something. Anything. I'd give up the hammer for it.\"",
    again: "The land is flatter than your family remembers. Dunmar Holt waves from a long way off. \"I've been practising losing,\" he calls.",
    hour: "\"The quarry bell, at noon,\" Dunmar says. \"It rang and we all went to lunch. I hear it from underneath sometimes. There's a stair. I didn't dig that one.\"",
    accepts: "You beat him at arm wrestling, or he lets you. He shakes your hand for a long time, then goes to apologise to the horizon.",
    refuses: "Your arm meets the table. The table meets the floor. \"Ah well,\" says Dunmar, and picks you up.",
    falls: "The hammer lands and stays down. Dunmar looks relieved to be tired.",
    wins: "He is very gentle about it. You still end up some distance from your boots.",
  },
  {
    itemId: 'world_bow', name: 'Ferrin Lisk', stat: 'luk',
    meeting: "An archer sits facing a wall, on purpose. \"I retired from distance,\" says Ferrin Lisk. \"Tell me the farthest place you ever wanted. If it's far enough, you'll need this bow more than I do.\"",
    again: "Ferrin Lisk is still facing the wall. \"I saw you coming,\" the archer says. \"About a generation ago.\"",
    hour: "\"Someone looked out of a window,\" says Ferrin. \"That's all it was. The street they were looking at is a long way down. I stopped counting the steps at the clouds.\"",
    accepts: "You name the place. Ferrin turns round, finds it, and is quiet. \"Take the bow,\" says the archer. \"I think I'll walk there while I still have knees.\"",
    refuses: "\"I can see that from here,\" says Ferrin, still facing the wall. The bow stays on its hook.",
    falls: "You get close, which nobody has managed before. Ferrin seems pleased to meet someone at arm's length.",
    wins: "The arrow arrives before the argument does.",
  },
  {
    itemId: 'world_staff', name: 'Magister Oune', stat: 'mag',
    meeting: "Magister Oune stands on one leg and the sky stands with her. \"If I wobble, the stars slip,\" she explains. \"I will give this staff to anyone who asks me one question I can't answer. Slowly, please.\"",
    again: "\"Other leg,\" says Magister Oune, by way of news. She has been looking forward to you since your last funeral.",
    hour: "\"The clouds turned,\" she says, \"and it was going to be wet. The rest of the weather is stored below. The stairs down have no end. I have checked from here.\"",
    accepts: "You ask her what she would like for dinner. A hundred years pass across her face. She hands you the sky, sits down on the grass, and starts to think about soup.",
    refuses: "She answers before you finish, then answers what you meant. Two constellations nod.",
    falls: "Oune wobbles. The stars slip a finger's width and catch. You are holding what caught them.",
    wins: "She does not move. Everything else does.",
  },
  {
    itemId: 'world_spear', name: 'Bosk the ferryman', stat: 'str',
    meeting: "The ferry has not moved in four hundred years. Neither has the river, near it. \"It's the anchor,\" says Bosk the ferryman. \"Too good at its job. Help me haul it up and it's yours.\"",
    again: "\"Mind the step,\" says Bosk the ferryman. \"You didn't, last life.\" The ferry is exactly where your ancestors left it.",
    hour: "\"First foot out of bed,\" Bosk says. \"Cold floor. That's the hour I got. It goes on down from there, step after step, and never once reaches the kitchen.\"",
    accepts: "You pull until your hands split. The anchor comes up, and the river remembers itself. Bosk drifts off downstream, waving, older with every bend.",
    refuses: "The rope wins. Bosk pats your shoulder and puts the kettle on. Nothing on this boat is in a hurry.",
    falls: "The spear comes free of the riverbed. The ferry lurches, and four hundred years of river go past all at once.",
    wins: "You push. The whole world, which is attached to him, does not.",
  },
  {
    itemId: 'world_scythe', name: 'Madam Penny', stat: 'luk',
    meeting: "Madam Penny pays for your drink, your lodging and a hat you haven't bought yet. \"I like to be ahead,\" she says. \"The scythe is for sale. The price is a debt, forgiven. A real one, dear.\"",
    again: "\"Your account is in good order,\" says Madam Penny. \"Your last one was a scandal, dear. I paid it off.\"",
    hour: "\"The rent was due that Tuesday,\" she says. \"It never came, so nobody ever paid. The ledger's still open, at the foot of a stair that hasn't got one.\"",
    accepts: "You cross out a name and mean it. Madam Penny closes her purse for the first time in memory. \"Now I shall have to owe somebody,\" she says, thrilled.",
    refuses: "\"You'd ask for it back by spring,\" says Madam Penny. She pays for your disappointment, too.",
    falls: "She counts the blow, finds it correct, and settles up.",
    wins: "It turns out you were behind on your payments. The scythe collects.",
  },
  {
    itemId: 'world_wand', name: 'Little Ode', stat: 'cha',
    meeting: "A nine-year-old stands alone at the crossroads. The birds stop when she speaks. \"I've been nine for six hundred years,\" says Little Ode. \"I'd like a bedtime story. A good one. I've heard the others.\"",
    again: "\"You came by before, with a different nose,\" says Little Ode. \"I'm still not asleep.\" She has already sat down to listen.",
    hour: "\"It's somebody saying good morning,\" Ode says. \"I say it down the long stairs sometimes. Something says it back. It isn't very good at it yet.\"",
    accepts: "You are halfway through when she yawns. It is her first. She puts the wand in your hand so she can hold her blanket. In the morning her sleeves are too short.",
    refuses: "\"The fox did it,\" says Little Ode, one page in. The fox did do it. She wanders off to find someone better.",
    falls: "She drops the wand and bursts into tears, like anyone her age. You have won, and it is horrible.",
    wins: "She says one word. You had not known it was yours until it stopped working.",
  },
  {
    itemId: 'world_greatsword', name: 'Harrow', stat: 'str',
    meeting: "A man in half a crown is mending a fence. The sword holding up the gate has ended nine kingdoms, his own included. \"I'm Harrow,\" he says. \"Nobody in particular. Stand there and don't bow. It's harder than it looks.\"",
    again: "The fence is finished. Harrow has started on a second one. \"I met you before you were you,\" he says. \"I've been trying not to make a thing of it.\"",
    hour: "\"An empty court,\" says Harrow. \"One morning nobody came, and the roof stayed up. There's a throne at the bottom of the stairs, too, if they had a bottom. Leave it empty.\"",
    accepts: "Your knees complain. Crowds you cannot see hold their breath. You stay standing. \"There,\" says Harrow. He gives you the sword, and props the gate with a stick.",
    refuses: "Your head dips. It is only a little. \"Everyone does,\" says Harrow, and passes you a nail.",
    falls: "The last king of anywhere important sits down against his fence. \"Good,\" he says. \"That's all of us, then.\"",
    wins: "He used to have people for this. He does not need them.",
  },
  {
    itemId: 'armor_carapace_of_the_first_sun', name: 'Captain Runa Brand', stat: 'str',
    meeting: "The snow has melted in a circle around one soldier. \"Captain Runa Brand,\" she says. \"On watch. I was told someone would relieve me. If you can stand here until dark, the armor comes with the post.\"",
    again: "Captain Runa Brand checks a list. \"You're late,\" she says. \"By one lifetime. I've put it down as traffic.\"",
    hour: "\"A warm patch on a stone floor,\" says the Captain. \"A cat would have used it. The rest of that floor is under us. I guard the top step. Nobody's told me what the last one is.\"",
    accepts: "The sun goes down and you are still there. She unbuckles three centuries of plate and says her shoulders feel strange. She sleeps right where she drops.",
    refuses: "You sit down at dusk, just for a moment. She does not report you. She does take the post back.",
    falls: "Her guard breaks before she does. She salutes, a little crookedly, and gives you the watch.",
    wins: "She has held this spot against winters. You are not even weather.",
  },
  {
    itemId: 'armor_vestments_of_midnight', name: 'Father Nocturne', stat: 'mag',
    meeting: "Father Nocturne has been awake since before your country had a name. Night collects in his sleeves. \"Make it quiet,\" he begs. \"Properly quiet. I would give you the robe off my back.\"",
    again: "\"You snored,\" says Father Nocturne, with real envy. \"Last life. I sat outside and listened to all of it.\"",
    hour: "\"It's the end of the day,\" he says. \"The last hour, when you ought to go up to bed. I can only find stairs that go down. I've been down a good many.\"",
    accepts: "You hush the crickets, the river and finally the stars. The robe slides off a man already asleep. He is smiling. He has begun, softly, to age.",
    refuses: "It is almost silent. Then your stomach rumbles. Father Nocturne puts his face in his hands.",
    falls: "Midnight comes off him like a coat. Under it is an old man, asleep before he lands.",
    wins: "He turns down the light. All of it. You wake somewhere else, or you don't.",
  },
  {
    itemId: 'armor_wings_of_the_north_wind', name: 'Etta Gale', stat: 'luk',
    meeting: "The postwoman lands badly. Her wings are made of north wind and her bag has one letter in it. \"I'm Etta Gale, and I have never once walked a round,\" she says. \"Deliver this on foot. Then we'll talk about the wings.\"",
    again: "\"Forwarding address,\" says Etta Gale, ticking you off. \"New name, new nose, same soul. You people are murder on the paperwork.\"",
    hour: "\"A letter coming through a door,\" she says. \"I can hear it drop. I've flown down that stair for a week looking for the mat. It just keeps being stairs.\"",
    accepts: "You walk nine miles in the rain and knock. When you get back, Etta is standing in a puddle with her shoes off. She gives you the wings. She wants to feel the road.",
    refuses: "The letter gets there. You got there in a cart. \"I can tell from the boots,\" says Etta, and is gone.",
    falls: "The wind lets go of her shoulders. She lands properly, for once, and stays landed.",
    wins: "She goes straight up. You look up after her, which is the mistake.",
  },
  {
    itemId: 'armor_heart_of_the_volcano', name: 'Orrik Cindermaw', stat: 'cha',
    meeting: "The bakery is built around a man, and the man is the oven. \"Try the rye,\" says Orrik Cindermaw. Everyone in town says it is wonderful. \"I want an honest opinion. I'd give my breastplate for one.\"",
    again: "Orrik Cindermaw slides you a loaf before you sit. \"Your last life said it was lovely,\" he says. \"I haven't slept.\"",
    hour: "\"Bread rising,\" says Orrik. \"That's my hour. It smells right, but it never gets baked. The kitchen it belongs to is down the stairs. All of the stairs. I've not found the last.\"",
    accepts: "\"It's dry,\" you say. The town gasps. Orrik takes a bite, chews, and weeps with joy. He buckles the volcano onto you and opens a window.",
    refuses: "\"It's lovely,\" you hear yourself say. Orrik's face falls. He wraps you a second loaf.",
    falls: "The oven goes cold. Orrik sits among the loaves and, for the first time in an age, blows on his hands.",
    wins: "He opens the oven door. That is really all he does.",
  },
  {
    itemId: 'armor_citadel_of_glass', name: 'The Lady Verrine', stat: 'cha',
    meeting: "You take her for a window until the window sighs. \"People look through me,\" says The Lady Verrine. \"Look at me instead. Don't flinch. I'll know. You're reflected in most of it.\"",
    again: "\"There's a smudge where you stood,\" says The Lady Verrine. \"It has been there a lifetime. I didn't like to clean it.\"",
    hour: "\"Light through a clean window,\" she says. \"Somebody had just washed it. I can see the house from here, down through every step of that stair. Nobody is in.\"",
    accepts: "You see every crack, and your own face in each one. You keep looking. She steps out of the armor. She is smaller than the glass, and much warmer.",
    refuses: "You glance away for half a breath. She turns until the sun is behind her, and there is nothing there at all.",
    falls: "It does not shatter. It simply opens. She asks you to mind the edges.",
    wins: "Every blow you land comes back exactly as you sent it.",
  },
  {
    itemId: 'armor_shell_of_the_deep', name: 'Uncle Barnacle', stat: 'luk',
    meeting: "The tide goes out and leaves a man standing there, annoyed. \"Uncle Barnacle,\" he says, through a good deal of water. \"What's the news from the shore? If it's good, take the shell. I've been under since the last lot.\"",
    again: "\"Not you again,\" says Uncle Barnacle, and beams. A crab in his beard appears to recognise you as well.",
    hour: "\"One puddle,\" he says. \"First of the day. I thought I'd see how deep it went. There's steps in it, you know. I went down till the fish stopped, and there were still steps.\"",
    accepts: "You tell him about bridges, and biscuits, and who won. \"Biscuits!\" says Uncle Barnacle. He leaves the shell on the sand and goes to see for himself, drying out as he walks.",
    refuses: "He has heard it. A herring told him. The tide comes back in and he goes with it, still tutting.",
    falls: "The sea lets out a breath it has been holding for centuries. The shell rolls to your feet.",
    wins: "You had forgotten you were standing in the ocean. He had not.",
  },
  {
    itemId: 'armor_the_ivory_sentinel', name: 'Sir Emmerant', stat: 'cha',
    meeting: "A white knight guards an empty field. There was a city here once. \"This way is closed,\" says Sir Emmerant, then, more quietly, \"Has anyone said when I finish? I would need it said properly.\"",
    again: "\"Halt,\" says Sir Emmerant. \"Oh. It's you. Pass, friend.\" There is still nothing to pass into.",
    hour: "\"The changing of the guard,\" he says. \"I hold the moment just before it. My relief is on the way up. I hear boots on the stairs. I have heard them for five hundred years.\"",
    accepts: "You stand up straight and tell him the watch is ended, and well kept. His visor stays down for some time. When he walks away, the armor is still at attention.",
    refuses: "\"You lack the rank,\" says Sir Emmerant, apologetically. He goes back to guarding the grass.",
    falls: "\"The post has fallen,\" he reports, to nobody. He sounds as if he has put down something heavy.",
    wins: "The way was closed. He did mention it.",
  },
  {
    itemId: 'armor_shroud_of_the_red_moon', name: 'Widow Sanguine', stat: 'cha',
    meeting: "She is dressed for a funeral and holding a wedding invitation. \"They call me Widow Sanguine, but he's only late,\" she says. \"Dance with me while I wait. Dance well and I'll give you the shroud. I won't be needing black.\"",
    again: "\"I watched you go, a lifetime ago,\" says Widow Sanguine. \"You walk like someone who can dance.\" The moon behind her is red, and a little bigger.",
    hour: "\"The wedding was that Tuesday,\" she says. \"He'll be on the stairs, straightening his collar. It's a long way up. I call down, now and then, to say I'm not cross.\"",
    accepts: "You dance until the moon goes white. She thanks you, folds the shroud into your arms, and goes to put on something yellow. She looks her age. It suits her.",
    refuses: "You count the steps out loud. She is very gracious. She goes back to watching the road.",
    falls: "The red drains out of the moon. \"He really isn't coming, is he?\" she says, and lets you take the black.",
    wins: "It is a beautiful dance. You are not leading, and it is nearly over.",
  },
  {
    itemId: 'armor_garden_of_arms', name: 'Hesper Bramble', stat: 'str',
    meeting: "The scarecrow is wearing legendary armor and the roses are growing swords. \"Weeds,\" says Hesper Bramble, pointing at the swords. \"Give me an hour on your knees out here and you can have what the scarecrow's got.\"",
    again: "\"You came back,\" says Hesper Bramble, and hands you a trowel. \"So did the weeds. Everything does, if you leave it long enough.\"",
    hour: "\"Rain on the beans,\" says Hesper. \"It's always just about to stop. The bean rows go down in steps, past the wall, past the well. I've never got to the end to weed it.\"",
    accepts: "The hour takes all day. Your back will never forgive you. Hesper undresses the scarecrow, looks over the clean beds, and sits down to be tired in them.",
    refuses: "You pull up a prize marrow. There is a silence. You are shown the gate.",
    falls: "The swords drop their petals. Hesper leans on her spade and says it was getting overgrown anyway.",
    wins: "Everything in the garden is sharp, and all of it likes her better.",
  },
  {
    itemId: 'armor_the_last_bastion', name: 'Grandmother Wall', stat: 'cha',
    meeting: "Armies have broken on this doorstep. It is very clean. \"Wipe your feet,\" says Grandmother Wall. \"Properly. Then tell me you've eaten. If you mean both, there's armor in the hall that wants a use.\"",
    again: "\"You've got thin,\" says Grandmother Wall. \"Dying does that.\" There is already a plate out for you.",
    hour: "\"The children coming home,\" she says. \"All that noise in the hall. I leave the cellar door open for them. It's a lot of stairs for little legs, so I leave a light on, too.\"",
    accepts: "You wipe your feet. Then you wipe them again, for her sake. She buttons you into the armor and does up the collar too tight. Her hands have started to look like a grandmother's.",
    refuses: "She looks at the mat. She looks at your boots. You are given a sandwich and sent home.",
    falls: "The wall comes down, and it was mostly her. She asks if you hurt yourself.",
    wins: "You were told about the mat.",
  },
  {
    itemId: 'accessory_loop_of_time', name: 'Jory Again', stat: 'luk',
    meeting: "\"There you are,\" says a stranger. \"You're about to ask my name. It's Jory Again. You're about to laugh.\" You do. \"Tell me a joke I haven't heard, and I'll give you the ring. This is my favourite part.\"",
    again: "\"This time it really is the second time,\" says Jory Again. He looks shaken. \"I had a whole bit prepared.\"",
    hour: "\"It's the hour that felt just like the last one,\" Jory says. \"I walked down the stairs to get out of it. Same stair, every time. Then once, a different stair. I ran back up.\"",
    accepts: "You make one up, badly, on the spot. Jory opens his mouth to finish it and can't. \"I didn't know that one,\" he says. He takes off the ring and steps into a minute he has never seen.",
    refuses: "He says the ending with you, and does your pause better. \"Next time,\" says Jory. He would know.",
    falls: "\"Huh,\" says Jory. \"You never win.\" He looks around at the afternoon as if somebody had just built it.",
    wins: "He has seen this fight. He walks you through it.",
  },
  {
    itemId: 'accessory_tear_of_the_ocean', name: 'Merrin Salt', stat: 'cha',
    meeting: "Merrin Salt cries at funerals for a living and has not meant it in three hundred years. \"I've one real tear left,\" she says, touching her necklace. \"Tell me something worth crying for, and it's yours.\"",
    again: "\"I did yours,\" says Merrin Salt. \"The funeral. Good turnout. I nearly felt something at the sandwiches.\"",
    hour: "\"Somebody had a good cry that day, over nothing,\" says Merrin. \"You feel so much better after. It ran away down the stairs. I followed it until my candle gave up.\"",
    accepts: "You tell her about someone you lost. She starts to say how sorry she is and then she is, all at once. She presses the necklace on you, and goes on crying, and says thank you.",
    refuses: "\"Very moving,\" says Merrin Salt, and makes a note of her fee. Her eyes are perfectly dry.",
    falls: "The chain snaps. One tear falls, and three hundred years of the others come after it.",
    wins: "It turns out the ocean was only waiting to be asked.",
  },
  {
    itemId: 'accessory_eye_of_the_eclipse', name: 'Professor Umber', stat: 'mag',
    meeting: "It goes dark, politely, around one man and his papers. \"Professor Umber,\" says the man. \"I have been right since the old calendar. Find one error in my notes and I will give you my monocle. I beg you.\"",
    again: "\"Subject returned,\" writes Professor Umber. \"As predicted.\" He underlines it. He does not look happy about it.",
    hour: "\"A cloud crossed the sun for one minute,\" he says. \"I've measured everything about it. It's attached to a staircase. I calculated the number of steps, and the number asked me to stop.\"",
    accepts: "Page nine hundred. He has spelled his own name wrong. Umber stares, then laughs, then sits down on the floor. The sun comes back. He hands you the eclipse.",
    refuses: "You find one. It is a coffee stain. He is so sorry, and explains the stain.",
    falls: "\"I had not predicted that,\" says Professor Umber. It is the happiest anyone has ever sounded about losing.",
    wins: "He had this written down on Monday, with a diagram.",
  },
  {
    itemId: 'accessory_crown_of_roots', name: 'Mother Tansy', stat: 'cha',
    meeting: "You lean on a tree and the tree says, \"Do you mind?\" There is a face in the bark, and a crown. \"Mother Tansy,\" it says. \"I would like to be left alone. Do it nicely and I might miss you.\"",
    again: "\"You were an acorn's height, last time,\" says Mother Tansy. She has grown a branch at exactly the height people lean on.",
    hour: "\"The cat slept through it,\" says Mother Tansy. \"That's my hour. Not a thing happened. My roots go down beside the stair, and they haven't found the end either. They say it's quiet.\"",
    accepts: "You say good evening, step around the roots, and go. Halfway home you find the crown in your hood. By autumn the tree has turned gold, as trees should.",
    refuses: "You ask if she is sure. Everybody asks if she is sure. A twig points the way out.",
    falls: "The crown comes loose with a crack like winter. She says it was heavy. She says to mind the nest.",
    wins: "You have been fighting in a forest. It was all her.",
  },
  {
    itemId: 'accessory_star_of_winter', name: 'Eirwen Frost', stat: 'luk',
    meeting: "Eirwen Frost sells ice, in winter, to nobody. The star at her throat has frozen the road solid. \"I'll take something warm for it,\" she says. \"Not soup. People always try soup.\"",
    again: "\"Still cold,\" reports Eirwen Frost. She has kept something from your last life in a block of ice. It is a mitten.",
    hour: "\"The first breath you can see,\" says Eirwen. \"Somebody opened the back door that morning and laughed at it. I felt the draught. It comes up the long stairs, and it never warms.\"",
    accepts: "You hold her hand and don't let go, though it hurts. After a while, it hurts less. The star comes off its chain. Eirwen shivers, astonished. She has never been able to before.",
    refuses: "It was soup. She freezes it for you, to be kind, and sells it back at cost.",
    falls: "The road thaws from the middle outward. Eirwen stands in the mud and undoes her top button.",
    wins: "The cold is not something she does. It is something she stops holding back.",
  },
  {
    itemId: 'accessory_ouroboros_seal', name: 'Mister Coil', stat: 'mag',
    meeting: "Two men are arguing on a doorstep about rent. They are both Mister Coil. \"He says I owe me,\" says the tenant. \"I do,\" says the landlord. \"End this argument and take the seal. We used it on the lease.\"",
    again: "\"We've made progress,\" say both of Mister Coil. They have swapped sides. They would like you to start from the beginning.",
    hour: "\"Yesterday's dinner, for lunch,\" says Mister Coil. \"The day eats the day before. There's a stair in my cellar that does the same. I went down it and came out furious, on the same step.\"",
    accepts: "\"Then marry the rent to the roof,\" you say, \"and call it even.\" It makes no sense. It also has no answer. One of him leaves. The other hands you the seal and enjoys the quiet.",
    refuses: "\"Which proves my point,\" say both of him. You are now a third party to the lease.",
    falls: "One Mister Coil catches the other. \"All right,\" they say. \"All right.\" Then there is only one of him to say it.",
    wins: "You knock one down. He gets up behind you, and he has brought himself.",
  },
  {
    itemId: 'accessory_key_to_tomorrow', name: 'Wren Latch', stat: 'luk',
    meeting: "Every door in the street clicks as the locksmith goes by. \"Wren Latch,\" says the locksmith, holding up one key. \"It fits a day, not a door. Show me the lock you never opened, and why, and we might swap.\"",
    again: "\"You left it on the latch,\" says Wren Latch. \"When you died. I went round and closed up for you.\"",
    hour: "\"It's a front door, clicking shut,\" says Wren. \"Someone going out into a Tuesday. The door's still down there, past more stairs than I've got years. There's a handle on each side. Somebody's holding the other one.\"",
    accepts: "It is a small lock, and the reason is smaller. You open it. Wren listens to the click with closed eyes, then puts the key in your palm. \"I don't have to know what's behind the last one,\" says the locksmith. \"You do.\"",
    refuses: "\"That one was never locked,\" says Wren, trying the handle. It wasn't. You both look at it for a while.",
    falls: "The key turns in the air by itself. All down the street, doors swing open, and people look out to see who's there.",
    wins: "Wren shuts something. You were most of the way through it.",
  },
  {
    itemId: 'accessory_butterfly_of_dawn', name: 'Pia Mothwick', stat: 'mag',
    meeting: "Pia Mothwick has one of everything with wings, pinned and labelled. The last one is alive, and glowing, on her collar. \"I can't pin it,\" she says. \"I can't let it go. Talk me into one or the other.\"",
    again: "\"I drew you,\" says Pia Mothwick, turning to a page. \"Both times. Notice the markings.\" You notice the markings.",
    hour: "\"A window left open,\" Pia says. \"That's how it got in. Or out. They all fly the same way when I leave the lid off. Down the stairs. I've never heard one land.\"",
    accepts: "She opens the cases first. The sky fills up. The last one circles, thinks about it, and settles on you. \"Oh,\" says Pia Mothwick. \"It was never about me.\" She is laughing.",
    refuses: "You say something sensible about nature. She writes it down, labels it, and pins it to a board.",
    falls: "The glass breaks, and everything she ever caught leaves at once. One stays behind, on your hand.",
    wins: "A very small wing moves. The wind it starts is yours.",
  },
  {
    itemId: 'accessory_seven_peaks', name: 'The Brothers Seven', stat: 'str',
    meeting: "One man sits at a table laid for seven. \"We're The Brothers Seven,\" he says. \"I'm the one who's left.\" He looks at your arms. \"That chair's stuck. If you can pull it out, sit down. It was the eldest's. So was the ring.\"",
    again: "\"You're in his seat,\" says the last of The Brothers Seven, and pours you a drink. \"No, stay. He'd have hated an empty one.\"",
    hour: "\"Family lunch,\" he says. \"All of us, all talking. I can hear them. They went down the stair one at a time to see what was keeping the others. I was doing the dishes.\"",
    accepts: "The chair has been stuck since the eldest stood up from it. It moves. You sit, and he tells you all their names. After the last one, he slides the ring over and finally clears the plates.",
    refuses: "The chair does not budge. \"He was heavy,\" says the brother, fondly. You eat standing up.",
    falls: "Six shadows let go of his shoulders. He looks round for them, then down at his own two hands.",
    wins: "There is one of him. You are hit seven times.",
  },
  {
    itemId: 'accessory_the_falling_sun', name: 'Asher Low', stat: 'cha',
    meeting: "He is at the edge of the village with his hat on, and it has been sunset all day. \"Just off,\" says Asher Low. \"I've been just off for years. Nobody's ever said goodbye right. If you did, I think I could go.\"",
    again: "\"Still here,\" says Asher Low, embarrassed, hat in hand. \"And you were the one who left. Well. Hello. I'm no good at those either.\"",
    hour: "\"It's the end of it,\" Asher says. \"Dusk, that Tuesday. Everyone going in for the night. I should have gone in, too. It's only down the stairs. It's only that they don't stop.\"",
    accepts: "You don't make a speech. You say you were glad of the company, and you wait until he's out of sight. The sun goes down behind him. It is in your pocket when you get home.",
    refuses: "You say, \"See you soon.\" Asher Low sighs, and puts down his bag again.",
    falls: "The sun sets. It has been owed for a very long time. Asher tips his hat, and this time he goes.",
    wins: "\"Goodbye,\" says Asher Low. It turns out he only had trouble hearing it.",
  },
]

// Above every boss, and just within reach of a perfect character with a full party.
export const keepers: Keeper[] = cast.map((keeper, index) => ({ ...keeper, power: 530 + index }))

function cards(keeper: Keeper): GameEvent[] {
  const known = `keeper_${keeper.itemId}_known`
  const gone = `keeper_${keeper.itemId}_gone`
  const item = [...arsenal, ...regalia].find((entry) => entry.id === keeper.itemId)!.name
  const name = keeper.name.replace(/^The /, 'the ')
  const met = (...flags: string[]): Effects['deed'] =>
    ({ id: known, text: `Met ${name}, untouched by the years.`, flags: [known, ...flags] })
  const released = { id: gone, text: `${keeper.name} began to age. One lost hour is free.`, flags: [known, gone] }
  const card = (id: string, text: string): GameEvent => ({
    id, title: keeper.name, text, ageRange: [16, 9999], weight: 0, chainOnly: true, tags: ['keeper'],
    choices: [
      {
        label: 'Ask about the hour',
        outcomes: [{
          chance: 1, log: keeper.hour,
          effects: {
            remember: { id: `keeper_${keeper.itemId}`, text: `You asked ${name} about a lost hour.`, tags: ['keeper'], weight: 2 },
            deed: met('stair_rumoured'),
          },
        }],
      },
      {
        label: `Bargain for ${item} · {years:10}20 health`, requires: { inventorySpace: true, minHealth: 21 },
        check: { stat: keeper.stat, dc: 85 },
        success: {
          log: keeper.accepts,
          effects: { gainItem: keeper.itemId, health: -20, yearsLost: 10, deed: released },
        },
        failure: { log: keeper.refuses, effects: { happiness: -3, deed: met() } },
      },
      {
        label: `Fight for ${item}`, requires: { inventorySpace: true }, fight: { power: keeper.power, cause: 'keeper' },
        success: { log: keeper.falls, effects: { gainItem: keeper.itemId, kar: -5, deed: released } },
        failure: { log: keeper.wins, effects: { deed: met() } },
      },
      { label: 'Walk away', outcomes: [{ chance: 1, log: `You left ${name} to it.`, effects: { deed: met() } }] },
    ],
  })
  return [card(`keeper_${keeper.itemId}`, keeper.meeting), card(`keeper_${keeper.itemId}_again`, keeper.again)]
}

export const keeperEvents: GameEvent[] = keepers.flatMap(cards)
