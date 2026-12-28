我们每天都生活在一个由无数物质、技术、劳动、制度、历史和地理关系共同构成的世界中，但我们通常只能接触到这些关系最终呈现出来的物件。

Our everyday lives are shaped by countless relationships between materials, technologies, the work people do, the institutions they live with, and the histories and geographies that connect them. Often, all we ever come into contact with are the objects that emerge from these relationships.

这些我们每天接触的物体有一半可见，一半隐藏。一包笔记本背后可能存在一座造纸厂、一条河流、一项环境法规、一家跨国企业。两个看似毫不相干的物件，也可能共享某种生产条件、历史渊源或供应网络。如果我们从物体自身的视角展开探索，沿着它身上留下的线索不断追溯，我们熟悉的日常生活的另一面将会怎样在我们面前展开？

The objects we handle every day are half visible, half hidden. Behind a pack of notebooks there might be a paper mill, a river, an environmental regulation and a multinational company. Two seemingly unrelated objects might have been made under similar conditions, share a history or belong to the same supply network. If we took an object’s own perspective and followed the clues left on it, how might the other side of our familiar, everyday lives unfold before us?

我最初设计 LookOut 的想法很简单。我觉得，如果能通过一种有点好玩的数据可视化方式，让人们自由探索日常物件，将它们背后那些平时难以察觉的信息和关联一点点挖掘出来，应该会是一件很有意思的事情。

I started designing LookOut with a fairly simple idea. I thought it might be fun to play around with data visualisation and give people the freedom to explore everyday objects, uncovering, little by little, information and connections that usually escape our notice.

## LookOut 是如何运作的？

## How does LookOut work?

LookOut 结合了多模态大语言模型、公共数据检索与交互式数据可视化技术。系统从一张照片出发，识别其中的物件及其表面可辨认的细节，例如品牌名称、产品型号、条形码和认证标志等，并将这些细节作为进一步检索和追溯的线索，最终以非线性的形式展示一张可供探索的数据地图。  
整个交互主要由三个部分构成。

LookOut combines multimodal large language models, searches of public records and interactive data visualisation. Starting with a photograph, it identifies objects and picks out details visible on their surfaces, such as brand names, model numbers, barcodes and certification marks. It uses these details as clues for further searches and arranges what it finds into a map you can explore in any order.  
There are three main parts to the interaction.

1.**照片（Photograph）**

首先，你需要选择一张照片，它可能只拍摄到一个物体，也可能包含多个物件。每个被识别的物件都会经历多层信息检索，每个可供探索的信息点会以红色圆点呈现，你可以从任何一个引起你好奇的地方开始对这件物品的溯源之旅。

First, pick a photograph. It might show a single object or several. For each object it recognises, LookOut follows up on the clues it finds over several rounds of searching. A red dot marks each detail you can explore. You can start tracing the object’s history wherever something catches your eye.

![A photograph of a desk in LookOut, with red dots marking the details you can explore](lookout-figures/en-1-photo.png)

2.**探索地图（Map）**

接着，检索到的信息以多层分支地图的形式逐渐展开。每一个被揭开的节点都以物件的第一人称视角讲述与之相关的信息，并提供相应的数据来源和可以继续探索的方向。有些线索能够延伸到很远的地方，有些则因为缺乏可追溯的记录而戛然而止。整个过程有点像在游戏中逐渐揭开一张被迷雾覆盖的地图。

As you explore, the information LookOut has gathered unfolds into a map with several layers of branching paths. At each node you uncover, the object tells you part of its story in the first person. You can check the sources and see where you might go next. Some trails take you surprisingly far. Others come to an abrupt end when there are no more records to follow. It feels a little like uncovering a map hidden in fog as you play a game.

![A partly explored map of a pouch of rolling tobacco, with several paths still in the fog](lookout-figures/en-2-map.png)


3.**收集（Collection）**

随着更多照片被加入，已经探索过的物件及其关联信息会逐渐汇集在同一张地图上，在收集页里能够随时查看总览和加入新的照片，这允许你在一个更广泛的背景下了解你正在探索的这件物品：当不同物件的探索路径指向同一条记录时，它们便会在地图上交汇，此时你也许会发现不同物品之间一些意想不到的联系，这构成了隐藏信息的另一种形式。

As you add more photographs, the objects you’ve explored and what you’ve learnt about them come together on a single map. You can return to Collection at any time to see the whole map or add another photo. Here you can see the object you’re exploring in a wider context. When paths from different objects lead to the same record, they meet on the map. You might spot an unexpected connection between two objects. The connection itself is another piece of information that was hidden from view.

![The whole Collection map after exploring all 17 sample photographs](lookout-figures/en-3-collection-all.png)

![A closer view of the Collection map, with BlackRock highlighted as a point where paths from different objects meet](lookout-figures/en-3-collection-hover.png)

目前公开的初版提供了17张示例照片及预先通过Claude Agent进行的信息检索构成的探索路径，支持中英文交互。

The first public version includes 17 sample photographs. The paths you can explore are based on information gathered in advance using Claude Agent. You can explore them in English or Chinese.

## 我试图从中发展的研究问题

## Research questions I’m developing through LookOut

##### 数据可视化中的 Playful Interaction

##### Playful interaction in data visualisation

我对playful interaction如何激发人们对日常事物的好奇心驱动的探索很感兴趣，将其作用在数据可视化的领域则更关注使用者并没有明确的信息检索方向或探索目标的情况。

I’m interested in how playful interaction might encourage people to follow their curiosity about everyday things. In data visualisation, I’m particularly interested in what happens when people have no clear idea of what to look up or where they want their exploration to take them.

我目前计划进一步探究和理清lookout中有效的playful机制，尤其是究竟是什么使得这些交互具有可玩性？它们又是如何激发并维持一个人继续探索的好奇心的？比如：

一点一点地揭开信息|Progressive disclosure|  
自主选择分支|Self-directed exploration|  
不知道下一步会发现什么|Uncertainty and anticipation|  
发现两个不相干的东西存在关联|Serendipitous discovery|  
不断加入新的照片|Collecting|  
逐渐构建属于自己的信息地图|Personal knowledge mapping|

I’d like to take a closer look at which aspects of LookOut, if any, make the interaction feel playful, and how they might spark someone’s curiosity and keep them interested in exploring further. Here are a few possibilities I’d like to examine：

- **Progressive disclosure** — Revealing information a little at a time
- **Self-directed exploration** — Choosing which branch to follow
- **Uncertainty and anticipation** — Wondering what you might discover next
- **Serendipitous discovery** — Finding a connection between two seemingly unrelated things
- **Collecting** — Adding new photographs over time
- **Personal knowledge mapping** — Gradually building a map of your own

因此，我可能进一步研究的问题是，**如何从理论上理解并具体描述 playful interaction 中促进好奇心驱动探索的设计机制，以及这些机制如何应用于日常物件的信息可视化。**

One question I’d like to pursue is **how we might theorise and describe in concrete terms the design mechanisms through which playful interaction encourages curiosity-driven exploration, and how we might apply them to visualising information about everyday objects.**

##### 非线性人机交互与探索自主性

##### Non-linear human–AI interaction and agency in exploration

这个部分我想强调lookout中一个我尤其感兴趣的设计机制，就是信息的非线性组织与呈现。相较于将一张照片发送给对话式 AI，直接询问“这是什么？”并得到一长串文本答案，lookout中采取的非线性的探索方式试图提供更强的自主性，并借此方式提供更多元更深入或者说更意想不到的信息检索结果。因为传统的信息检索通常需要你事先知道自己想问什么。而 LookOut 有可能让你发现一些在看到它们之前，你根本不知道自己可以对此感到好奇的事情。我认为这也是它和直接向 AI 提问之间很有意义的区别。

One design choice in LookOut that particularly interests me is how information is organised and presented non-linearly. When you send a photo to a conversational AI and ask “What’s this?”, you often get a long answer to read through. In LookOut, I wanted to give you more say in how you explore, in the hope that you might uncover a wider range of information, dig deeper into a particular detail or, perhaps more interestingly, come across something unexpected. A conventional search usually requires you to know in advance what you want to ask. With LookOut, you might stumble upon something you had no idea you were curious about until you saw it. To me, that’s a meaningful difference between exploring with LookOut and asking an AI directly.

另外，即使面对同一个物件，每个人感到好奇的地方也可能截然不同，然而，在使用对话式AI 来了解一件物品的时候，模型通常需要预先决定在一次回答中提供哪些信息，以及以怎样的顺序和详略程度呈现它们，这样产出的结果并不总与用户的好奇点一致。所以，在 LookOut 中，我尝试将这些信息组织成一个可以自由导航的探索空间。使用者可以根据自己的兴趣决定从哪里开始、接下来探索什么、在某一条路径上深入到什么程度，以及何时转向另一条路径。

Even when two people are looking at the same object, they may be curious about entirely different things. In putting together a single reply, a conversational AI generally has to decide what to include, in what order and in how much detail. Those choices don’t always match what you’re curious about. So in LookOut, I’ve tried to organise the information into a space you can navigate freely. You decide where to start, what to explore next, how far to follow a particular path and when to turn to another.

在这个部分，我希望了解，**非线性的人机交互能否为使用者提供更多探索自主性，使 AI 辅助的信息探索过程更好地与个人不断变化的好奇心相契合。**

What I’d like to understand here is **whether non-linear human–AI interaction can give people more agency over their exploration, allowing AI-assisted exploration to follow their curiosity as it shifts.**

## 一些使用过程中的观察

## A few observations from using LookOut

在使用 LookOut 的过程中，有些探索结果相当出乎我的意料。例如，从我电脑支架下面的一包 Clairefontaine 笔记本出发，我可以一路追溯到一家造纸厂的环境许可证，进而了解到法国的自然与工业风险信息平台 Géorisques。有趣的是，从一包 LU 黄油饼干出发，沿着饼干生产工厂的相关记录，我也能抵达同一个平台。

Some of the things I came across while exploring with LookOut took me quite by surprise：  
Starting with a pack of Clairefontaine notebooks tucked under my laptop stand, for instance, I could follow a trail all the way to a paper mill’s environmental permit. That was how I came across Géorisques, a French website on natural and industrial risks. Interestingly, I could also get there from a packet of LU butter biscuits by following the records of the biscuit factory.

![Géorisques in the Collection, reached from both the Clairefontaine notebooks and the LU biscuits](lookout-figures/en-4-georisques.png)

我很难想象自己在日常生活中会出于什么原因主动去检索这些信息。这种获取信息的方式对我而言有趣的地方，可能在于我并不需要在一开始就知道自己想了解什么。每一次，我只需要对眼前的某个细节产生一点好奇，就可以继续往下探索。而在这个过程中，我又会发现一些此前根本没有想到过、却想要进一步了解的事情。

I can hardly imagine what would have prompted me to look any of this up in the course of an ordinary day. It gradually occurred to me that part of what I enjoy about looking things up this way might be that I don’t have to know what I want to find out when I start. At each step, I only have to be a little curious about some detail in front of me to keep going. Along the way, I find myself wanting to know more about things that had never even crossed my mind.

最近旅行时，我也发现，当我遇到一个感兴趣但不认识的物件，比起直接拍照询问 AI ，我会更想把它放进 LookOut 里看看。我想知道它与哪些其他事物存在关联，想在一个更丰富、更直观的背景下认识它。另外，每一次向 LookOut 中加入新的照片，都让我有一种在收集什么东西的感觉。这让我更想把这个原型发展为一个可以持续更新、不断加入新的物品的成熟产品，在理想的状态下，随着这些物件不断积累，最后应该能够得到一张日渐丰富的以我个人的日常生活为中心的信息地图，如果lookout能发展成一个每个人都可以在生活中用的软件的话，每个人的信息地图也都将各不相同并呈现出各自的特色和潜藏的个人兴趣点。

On a recent trip, I noticed that whenever something unfamiliar caught my eye, I was more tempted to put it into LookOut and see what came up than to take a photo and ask an AI what it was. I wanted to see what else it was connected to. Seeing those connections laid out in front of me would give me a richer sense of where the object fits in.

Each time I add a new photo to LookOut, I also get the feeling that I’m collecting something. It makes me want to develop the prototype into a tool I could keep using and adding things to. Ideally, as the objects accumulate, I’d end up with an increasingly detailed map of information centred on my own everyday life. If LookOut became something anyone could use in their daily life, I imagine each person’s map would take on a character of its own, perhaps revealing interests they hadn’t quite noticed themselves.

##  未来的工作与发展可能

## Future work and possibilities

目前，我仍在完善信息追溯的可靠性，尤其是如何处理关于某一类产品的公开信息与眼前这个具体物件之间的差距，以及如何在探索过程中呈现信息的不确定性和可追溯性的边界。

I’m still working on making the trails in LookOut more reliable. One difficulty is figuring out how much the public information available about a type of product can tell me about the particular object in front of me. I’m also working on ways to make it clear, as you explore, what remains uncertain and how far the available records can take you.

接下来，我希望通过进一步的设计迭代与用户研究，了解不同的信息揭示方式、路径组织方式和收集机制如何影响使用者的好奇心、探索自主性及持续探索的意愿，并尝试从中提炼出具体的playful交互的设计机制。从更长期的角度来看，我也很感兴趣，当 LookOut 成为一个可以持续使用和积累的个人探索工具时，我们是否有可能通过日复一日收集和探索身边的物件，逐渐建立起对自己所生活的世界的另一种认识。

Through further design iterations and user studies, I’d like to see how different ways of revealing information, organising paths and collecting objects affect people’s curiosity, their sense of agency and their willingness to keep exploring. From these observations, I hope to identify specific design mechanisms that make the interaction playful. In the longer term, I wonder what might happen if LookOut became a personal tool we could return to and keep adding to over time. Could collecting and exploring the things around us, day after day, gradually give us another way of understanding the world we live in?