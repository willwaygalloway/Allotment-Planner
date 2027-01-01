/* Crop guide for the planner.
   huw  : Huw Richards' Master Vegetable Sowing List (Productive Planting Plan 2.0).
          sow / har = months (1 = Jan). cov = the sowing months he marks as under cover.
          tp = weeks from sowing to transplanting [min, max]; null = sown or planted straight in the ground.
   rs   : Real Seeds' printed Sowing and Harvesting Calendar, read to the nearest half month.
          "3a" = early March, "3b" = late March. sow = normal sowing time, maybe = also possible,
          har = normal harvest, store = eaten from storage.
   th   : weeks from planting out (or sowing direct) to the first harvest.
   hw   : weeks one sowing keeps cropping. sp = spacing in cm. succ = weeks between repeat sowings.
   Timings are for a UK zone 8 garden; the planner shifts them for your frost dates. */
const H = (sow, cov, tp, har, harCov) => ({sow, cov:cov || [], tp, har, harCov:harCov || []});
const R = (sow, maybe, har, store) => ({sow, maybe:maybe || "", har, store:store || ""});
const CROPS = [
  {id:"aubergine", name:"Aubergine", fam:"solanaceae", how:"pot", sp:45, th:12, hw:10, tender:true, cover:true,
   huw:H([2,3],[2,3],[8,12],[7,8,9]), rs:R("2a-2b","1b,3a","7a-10a"), tip:"Sow with warmth in February or March and grow on in pots. Best in a greenhouse or polytunnel."},
  {id:"basil", name:"Basil", fam:"herbs", how:"module", sp:25, th:4, hw:14, tender:true,
   huw:H([2,3,4,5],[2,3,4,5],[6,8],[5,6,7,8,9,10],[9,10]), tip:"Needs warmth. Sow under cover and only plant outside in a warm, sheltered spot after the last frost."},
  {id:"bean-bush", name:"Dwarf French beans", fam:"legumes", how:"pot", sp:30, th:8, hw:7, tender:true,
   huw:H([3,4,5,6],[3,4],[4,4],[7,8,9,10]), rs:R("5a-5b","4b,6a","7a-9b"), tip:"Start in pots with warmth from late April and plant out after the last frost into warm soil. Huw plants them on a 30 cm grid."},
  {id:"bean-broad", name:"Broad beans", fam:"legumes", how:"module", sp:22, th:14, hw:5,
   huw:H([2,3,4,5],[2],[4,4],[6,7,8,9]), rs:R("2a-3b,9b-10b","","5b-8b"), tip:"Hardy. Real Seeds also sow them in autumn to overwinter. Pinch out the tips when pods set to put off blackfly."},
  {id:"bean-climbing", name:"Climbing French beans", fam:"legumes", how:"pot", sp:25, th:9, hw:9, tender:true,
   huw:H([3,4,5],[3,4],[4,4],[7,8,9]), rs:R("5a-5b","4b,6a","7a-9b"), tip:"Tender. Sow in pots and plant against canes after the last frost."},
  {id:"bean-runner", name:"Runner beans", fam:"legumes", how:"pot", sp:30, th:9, hw:10, tender:true,
   huw:H([3,4,5,6],[3,4],[4,4],[7,8,9,10]), rs:R("5a-5b","4b,6a","7a-9b"), tip:"Tender. Plant out after the last frost with a strong frame; keep picking and they keep cropping."},
  {id:"beetroot", name:"Beetroot", fam:"roots", how:"module", sp:10, th:9, hw:8, succ:4,
   huw:H([2,3,4,5,6,7],[2,3],[3,5],[5,6,7,8,9,10,11,12,1,2,3],[1,2,3]), rs:R("3b-6b","3a,7a","6b-10a","11a-1b"), tip:"Sow every few weeks from spring to July. Huw sows straight in rows 30 cm apart in June, thinning to 10 cm."},
  {id:"calabrese", name:"Calabrese (broccoli)", fam:"brassicas", how:"module", sp:40, th:13, hw:5,
   huw:H([2,3,4],[2,3],[6,8],[8,9,10]), rs:R("4a-5b","3b,6a","6b-8b"), tip:"Net against pigeons and cabbage white caterpillars."},
  {id:"psb-summer", name:"Purple sprouting broccoli (summer)", fam:"brassicas", how:"module", sp:60, th:18, hw:8,
   huw:H([2,3],[2,3],[6,8],[8,9,10]), tip:"Summer-cropping types sown early under cover."},
  {id:"psb-early", name:"Purple sprouting broccoli (spring)", fam:"brassicas", how:"module", sp:60, th:34, hw:8,
   huw:H([5],[],[6,8],[1,2,3,4]), rs:R("5a-5b","4b","3a-5b"), tip:"Takes up space for most of a year, but crops in the hungry gap. Stake tall plants for winter winds."},
  {id:"sprouts", name:"Brussels sprouts", fam:"brassicas", how:"module", sp:60, th:28, hw:12,
   huw:H([2,3,4],[2,3],[6,8],[11,12,1]), rs:R("3a-4a","4b-5a","11a-2b","10b"), tip:"Firm the soil well and stake plants for winter."},
  {id:"cabbage-spring", name:"Spring cabbage", fam:"brassicas", how:"module", sp:30, th:28, hw:8,
   huw:H([7,8],[],[6,8],[2,3,4,5,6]), rs:R("7b-9a","","3a-4b"), tip:"Sow in late summer; plants sit through winter and heart up in spring."},
  {id:"cabbage-summer", name:"Summer cabbage", fam:"brassicas", how:"module", sp:40, th:14, hw:6,
   huw:H([2,3],[2,3],[6,8],[7,8,9,10]), rs:R("4a-5a","3b,5b","7a-10a"), tip:"Net against pigeons and caterpillars."},
  {id:"cabbage-winter", name:"Winter cabbage & savoy", fam:"brassicas", how:"module", sp:50, th:20, hw:14,
   huw:H([4,5],[],[6,8],[10,11,12,1,2,3]), rs:R("4b-5b","4a,6a","10b-1a"), tip:"Hardy; stands in the bed through winter."},
  {id:"cauliflower", name:"Cauliflower", fam:"brassicas", how:"module", sp:50, th:14, hw:4,
   huw:H([3,4],[3],[6,8],[8,9,10]), rs:R("4a-5b","3a-3b,6a","8b-10a"), tip:"Needs firm, rich soil and steady watering or the heads stay small."},
  {id:"cauliflower-winter", name:"Winter & spring cauliflower", fam:"brassicas", how:"module", sp:60, th:32, hw:6,
   huw:H([5,6],[],[6,8],[1,2,3]), rs:R("9a-9b","8b","3b-4a"), tip:"A long-season crop: plan the bed around it."},
  {id:"carrots", name:"Carrots", fam:"roots", how:"direct", sp:5, th:12, hw:12, succ:5,
   huw:H([4,5,6,7],[],null,[7,8,9,10,11,12,1,2,3],[1,2,3]), rs:R("3a-7a","2b,7b","5b-10b","11a-2a"), tip:"Sow straight in the ground; they don't like being moved. Keep the seedbed damp until they come up."},
  {id:"celery", name:"Celery", fam:"other", how:"module", sp:30, th:14, hw:10,
   huw:H([3,4],[3,4],[6,8],[8,9,10]), rs:R("2b-3a","2a,3b","8b-12b"), tip:"Tiny seed: sow under cover with gentle warmth. Needs plenty of water."},
  {id:"celeriac", name:"Celeriac", fam:"roots", how:"module", sp:40, th:26, hw:10,
   huw:H([3,4],[3,4],[6,8],[10,11,12]), rs:R("2b-3a","2a,3b","8b-12b"), tip:"Sow early under cover; a long season makes bigger roots."},
  {id:"chicory", name:"Chicory & endive", fam:"salads", how:"module", sp:30, th:10, hw:10,
   huw:H([7,8,9],[],[4,4],[10,11,12]), tip:"Sow after midsummer; earlier sowings bolt."},
  {id:"coriander", name:"Coriander", fam:"herbs", how:"module", sp:20, th:5, hw:6, succ:4,
   huw:H([3,4,5,6,7,8],[3,8],[4,6],[5,6,7,8,9,10,11,12,1,2],[11,12,1,2]), tip:"Bolts in summer heat: little and often, and late sowings under cover crop through winter."},
  {id:"courgettes", name:"Courgettes", fam:"cucurbits", how:"pot", sp:90, th:7, hw:12, tender:true,
   huw:H([3,4,5,6],[3,4],[4,4],[6,7,8,9,10]), rs:R("5a-5b","4b,6a","7a-8b"), tip:"Tender. Two or three plants feed most households. Plant after the last frost."},
  {id:"cucumbers", name:"Cucumbers", fam:"cucurbits", how:"pot", sp:50, th:7, hw:10, tender:true,
   huw:H([3,4],[3,4],[4,4],[7,8,9,10]), rs:R("5a-5b","4b,6a","7a-9a"), tip:"Tender. Outdoor types after the last frost; others in the greenhouse."},
  {id:"dill", name:"Dill", fam:"herbs", how:"module", sp:20, th:6, hw:6,
   huw:H([4,5,6,7],[4],[3,4],[6,7,8,9,10]), tip:"Quick to bolt; sow a little every month."},
  {id:"fennel", name:"Florence fennel", fam:"other", how:"module", sp:30, th:9, hw:4,
   huw:H([3,4,5,6],[],[4,4],[6,7,8,9,10,11]), rs:R("3b-7a","3a,7b","6a-9b"), tip:"Midsummer sowings bolt least."},
  {id:"garlic", name:"Garlic", fam:"alliums", how:"sets", sp:15, th:34, hw:2,
   huw:H([10,11],[],null,[6,7]), tip:"Plant cloves in autumn, rows 30 cm apart, cloves 15 cm apart. In winter-wet soil, start them in modules under cover and plant out in spring."},
  {id:"kale", name:"Kale", fam:"brassicas", how:"module", sp:45, th:12, hw:30,
   huw:H([3,4,5,6,7,8],[3],[6,8],[7,8,9,10,11,12,1,2,3,4]), rs:R("3b-7a","3a,7b","5b-3b"), tip:"One sowing crops from late summer to spring."},
  {id:"kohlrabi", name:"Kohl rabi", fam:"brassicas", how:"module", sp:25, th:8, hw:4, succ:5,
   huw:H([2,3,4,5,6,7,8],[2,3],[4,6],[5,6,7,8,9,10,11]), rs:R("4a-6a","3b,6b","6a-10b","11a-1b"), tip:"Pick at tennis-ball size."},
  {id:"leeks", name:"Leeks", fam:"alliums", how:"module", sp:15, th:24, hw:20,
   huw:H([2,3,4],[2,3],[9,12],[11,12,1,2,3]), rs:R("3a-4b","2b,5a","10a-2b"), tip:"Long in the seed tray: plant when pencil-thick, often after early potatoes or broad beans."},
  {id:"lettuce", name:"Lettuce", fam:"salads", how:"module", sp:30, th:6, hw:8, succ:4,
   huw:H([2,3,4,5,6,7,8,9],[2,3,9],[4,4],[4,5,6,7,8,9,10,11,12,1,2,3],[11,12,1,2,3]), rs:R("2a-9a","1b,9b","3b-10b"), tip:"Sow a few every few weeks. Lettuce seed germinates badly in heat, so sow summer batches somewhere cool. Pick outer leaves to keep plants going."},
  {id:"mustards", name:"Mustards, mizuna & mibuna", fam:"salads", how:"module", sp:25, th:5, hw:10, succ:4,
   huw:H([2,3,4,5,6,7,8,9],[2,3,9],[4,4],[4,5,6,7,8,9,10,11,12,1,2,3],[11,12,1,2,3]), rs:R("2a-3a,6b-9a","1b,9b-10b","3b-5a,8b-11b"), tip:"Best sown from midsummer for autumn and winter picking; spring sowings bolt quickly."},
  {id:"oca", name:"Oca", fam:"other", how:"sets", sp:60, th:30, hw:4, tender:true,
   huw:H([3,4],[3,4],[4,6],[11,12]), tip:"Start tubers in pots under cover and plant after the last frost. Tubers swell only after the autumn equinox, so lift late."},
  {id:"onions-seed", name:"Onions from seed", fam:"alliums", how:"module", sp:25, th:18, hw:3,
   huw:H([2,3],[2,3],[4,4],[7]), rs:R("1b-3b","1a,4a","7b-9a"), tip:"Multisow 4–6 seeds per module and plant each clump as one."},
  {id:"onions-sets", name:"Onions from sets", fam:"alliums", how:"sets", sp:12, th:16, hw:3,
   huw:H([2,3],[2,3],[4,6],[7]), tip:"Huw starts sets in modules under cover and plants them out after 4–6 weeks; you can also push them straight into the soil in March."},
  {id:"napa", name:"Chinese cabbage", fam:"brassicas", how:"module", sp:35, th:8, hw:4,
   huw:H([6,7],[],[4,4],[8,9,10]), tip:"Sow after midsummer to stop it bolting."},
  {id:"pak-choi", name:"Pak choi", fam:"brassicas", how:"module", sp:25, th:5, hw:4, succ:4,
   huw:H([3,4,5,6,7,8,9],[3,9],[4,4],[5,6,7,8,9,10,11,12,1,2,3],[11,12,1,2,3]), rs:R("2a-3a,6b-9a","1b,9b-10b","3b-5a,8b-11b"), tip:"Late-summer sowings bolt less; fine mesh keeps flea beetle off."},
  {id:"parsley", name:"Parsley", fam:"herbs", how:"module", sp:25, th:8, hw:24,
   huw:H([3,4,5,6],[3],[5,6],[5,6,7,8,9,10]), tip:"Slow to germinate; be patient."},
  {id:"parsnips", name:"Parsnips", fam:"roots", how:"direct", sp:15, th:30, hw:16,
   huw:H([4,5],[],null,[11,12,1,2]), rs:R("4a-5a","3a-3b","10a-2b","3a,9b"), tip:"Always use fresh seed and sow straight in the ground. Frost makes them sweeter."},
  {id:"peas", name:"Peas", fam:"legumes", how:"module", sp:20, th:10, hw:5, succ:4,
   huw:H([3,4,5,6],[3],[4,6],[6,7,8]), rs:R("2b-5a","2a,5b","5b-8b"), tip:"Use deep modules or guttering; give them twiggy sticks or netting to climb."},
  {id:"peppers", name:"Peppers & chillies", fam:"solanaceae", how:"pot", sp:45, th:12, hw:12, tender:true, cover:true,
   huw:H([2,3],[2,3],[7,10],[7,8,9,10],[7,8,9,10]), rs:R("2a-3b","1b,4a","7b-9b"), tip:"Sow with warmth early. Best under cover all summer."},
  {id:"potato-early", name:"Potatoes, first early", fam:"potatoes", how:"sets", sp:30, th:14, hw:4,
   huw:H([3],[],null,[6,7]), tip:"Chit the seed potatoes from February, plant in March, and earth up or fleece if frost threatens the shoots."},
  {id:"potato-second", name:"Potatoes, second early", fam:"potatoes", how:"sets", sp:38, th:17, hw:4,
   huw:H([3],[],null,[7]), tip:"Chit from February; plant in March."},
  {id:"potato-main", name:"Potatoes, maincrop", fam:"potatoes", how:"sets", sp:40, th:22, hw:6,
   huw:H([3,4,5],[],null,[8,9,10]), tip:"The ones to store. Lift on a dry day and keep them dark."},
  {id:"radish", name:"Radish", fam:"brassicas", how:"direct", sp:5, th:5, hw:3, succ:2,
   huw:H([2,3,4,5,6,7,8,9],[2,3,9],[3,4],[3,4,5,6,7,8,9,10,11],[3,11]), rs:R("4a-7b","3a-3b,8a","5b-9b"), tip:"Huw sows short rows 30 cm apart, staggered over two weeks, and thins to 5 cm. Quick enough to fill gaps."},
  {id:"radish-winter", name:"Winter radish", fam:"brassicas", how:"direct", sp:15, th:12, hw:12,
   huw:H([7,8],[],[3,4],[10,11,12,1,2]), rs:R("7a-8b","9a","11a-2a","2b-3a"), tip:"Sow in summer for big roots to eat or store in winter."},
  {id:"rocket", name:"Rocket", fam:"salads", how:"module", sp:20, th:5, hw:8, succ:4,
   huw:H([2,3,4,5,6,7,8],[2,3],[4,4],[3,4,5,6,7,8,9,10,11,12],[3,10,11,12]), tip:"Late-summer sowings last longest; spring ones run to flower fast."},
  {id:"salsify", name:"Salsify", fam:"roots", how:"direct", sp:10, th:26, hw:12,
   huw:H([4,5],[],null,[10,11,12,1]), tip:"Sow straight in the ground; a long, slow crop."},
  {id:"shallots", name:"Shallots from sets", fam:"alliums", how:"sets", sp:20, th:24, hw:3,
   huw:H([11,12,1,2,3],[11,12,1,2,3],[4,6],[7,8]), tip:"Huw starts the sets in modules under cover over winter, then plants them out."},
  {id:"spinach", name:"Spinach", fam:"salads", how:"module", sp:30, th:6, hw:10, succ:4,
   huw:H([2,3,4,5,6,7,8],[2],[4,6],[4,5,6,7,8,9,10,11,12],[11,12]), tip:"For autumn and winter, Huw sows hardy spinach in deep modules in early August and plants out in early September, 30 cm apart. Spring sowings bolt in summer."},
  {id:"spring-onion", name:"Spring onions", fam:"alliums", how:"module", sp:20, th:8, hw:6, succ:4,
   huw:H([4,5,6,7],[4],[4,4],[7,8,9,10]), tip:"Multisow 6–10 seeds per module and plant each clump as one."},
  {id:"squash-summer", name:"Summer squash", fam:"cucurbits", how:"pot", sp:90, th:8, hw:10, tender:true,
   huw:H([3,4,5,6],[3,4],[4,4],[7,8,9]), rs:R("5a-5b","4b,6a","7a-8b"), tip:"Tender: plant after the last frost."},
  {id:"squash-winter", name:"Winter squash & pumpkins", fam:"cucurbits", how:"pot", sp:120, th:16, hw:3, tender:true,
   huw:H([4,5],[4],[4,4],[8,9,10]), rs:R("5a-6a","4b","9b-10b","11a-3b"), tip:"Tender and sprawling. Cure in the sun before storing."},
  {id:"swede", name:"Swede", fam:"brassicas", how:"module", sp:30, th:22, hw:16,
   huw:H([3,4,5],[3],[3,4],[9,10,11,12,1,2,3]), rs:R("5a-6a","6b","10a-12b","1a-3b"), tip:"Keep watered in summer; sweeter after frost."},
  {id:"sweetcorn", name:"Sweetcorn", fam:"other", how:"module", sp:40, th:14, hw:3, tender:true,
   huw:H([4,5],[4,5],[3,4],[8,9]), rs:R("5a-6a","4b,6b","8b-9b"), tip:"Plant in a block, not a single row, so it pollinates."},
  {id:"chard", name:"Swiss chard", fam:"salads", how:"module", sp:30, th:8, hw:30,
   huw:H([3,4,5,6,7],[3],[4,6],[5,6,7,8,9,10,11,12,1,2,3,4]), rs:R("3b-6b","3a,7a","5b-11a"), tip:"One sowing picks for months; a July sowing gives leaves through winter."},
  {id:"tomatoes", name:"Tomatoes", fam:"solanaceae", how:"pot", sp:50, th:10, hw:10, tender:true,
   huw:H([2,3],[2,3],[6,8],[7,8,9,10],[7,8,9,10]), rs:R("3a-4b","2a-2b,5a","6b-10b"), tip:"Sow with warmth and pot on. Plant outdoor types only after the last frost; bush types are easiest outside."},
  {id:"turnips", name:"Turnips", fam:"brassicas", how:"module", sp:20, th:7, hw:5, succ:5,
   huw:H([4,5,6,7,8],[],[3,4],[6,7,8,9,10,11,12]), rs:R("3b-6b","3a,7a","7a-10a","10b-12b"), tip:"Multisow 4 seeds per module, or sow direct."}
];
/* ---------- green manures ----------
   Sown to cover bare soil between crops: they stop weeds and rain washing the goodness out, and the
   clovers, beans and tares add nitrogen. General UK guidance (RHS, Garden Organic), not from Huw's list,
   though the same fields are used: huw.sow = sowing months, huw.har = months you'd cut it, th = weeks
   from sowing to cutting, hw = weeks to leave the cut tops before planting. For no-dig, cut at soil
   level before it flowers or seeds (winter ones are cut at the start of March), leave the tops as a mulch or compost them, and plant straight in. */
const GM_CROPS = [
  {id:"gm-mustard", name:"Mustard (green manure)", fam:"brassicas", how:"direct", sp:3, th:6, hw:1, gm:true,
   huw:H([3,4,5,6,7,8,9],[],null,[4,5,6,7,8,9,10,11]), tip:"The quickest cover: six weeks from sowing to cutting. It’s in the cabbage family, so don’t use it before cabbages, kale or other brassicas."},
  {id:"gm-phacelia", name:"Phacelia", fam:"other", how:"direct", sp:3, th:8, hw:2, gm:true,
   huw:H([3,4,5,6,7,8,9],[],null,[5,6,7,8,9,10,11]), tip:"Feathery leaves and blue flowers bees love. Related to no vegetable, so it fits anywhere in a rotation. Cut it as the first flowers open."},
  {id:"gm-buckwheat", name:"Buckwheat", fam:"other", how:"direct", sp:3, th:8, hw:2, gm:true, tender:true,
   huw:H([5,6,7,8],[],null,[7,8,9,10]), tip:"A fast summer cover that smothers weeds. Frost kills it, so sow after your last frost."},
  {id:"gm-clover", name:"Crimson clover", fam:"legumes", how:"direct", sp:3, th:10, hw:2, gm:true,
   huw:H([3,4,5,6,7,8],[],null,[5,6,7,8,9,10,11,3,4]), tip:"Adds nitrogen for the next crop, and its red flowers feed bees. Good before hungry crops like brassicas, squash and sweetcorn."},
  {id:"gm-tares", winter:true, name:"Winter tares", fam:"legumes", how:"direct", sp:3, th:26, hw:3, gm:true,
   huw:H([7,8,9],[],null,[2,3,4,5]), tip:"A vetch that grows through winter and adds nitrogen. Cut it in early spring, three weeks before you plant."},
  {id:"gm-fieldbeans", winter:true, name:"Field beans (green manure)", fam:"legumes", how:"direct", sp:10, th:22, hw:3, gm:true,
   huw:H([9,10,11],[],null,[2,3,4]), tip:"Big seeds you can sow late into autumn. They stand the winter and add nitrogen. Cut in early spring."},
  {id:"gm-rye", winter:true, name:"Grazing rye", fam:"other", how:"direct", sp:3, th:24, hw:4, gm:true,
   huw:H([8,9,10,11],[],null,[2,3,4]), tip:"The hardiest winter cover, with deep roots that open up the soil. It’s tough to cut: do it four weeks before planting and cover with compost or cardboard."}
];
CROPS.push.apply(CROPS, GM_CROPS);
/* ---------- cut flowers ----------
   Annuals, bulbs and tubers that are easy to grow for cutting on an allotment. General UK guidance
   (RHS, Sarah Raven-style cutting gardens), not from Huw's list; the same fields are used, with
   huw.har = the months it flowers, th = weeks from planting out (or sowing in place) to the first
   flowers, hw = weeks it keeps flowering if you keep cutting. "start" replaces the usual sowing words. */
const FLOWER_CROPS = [
  {id:"fl-sweetpea", name:"Sweet peas", fam:"flowers", how:"module", sp:20, th:10, hw:10,
   huw:H([1,2,3,4],[1,2,3],[6,8],[6,7,8,9]), tip:"Sow in deep modules or root trainers. Pinch out the tip at three or four pairs of leaves, grow up a 2 m frame, and pick every couple of days or they stop flowering.", stems:"5–8 stems a plant a week at the peak"},
  {id:"fl-cosmos", name:"Cosmos", fam:"flowers", how:"module", sp:40, th:8, hw:14, tender:true,
   huw:H([3,4,5],[3,4],[6,8],[7,8,9,10]), tip:"Frost-tender: plant out after your last frost. Pinch out the tip for bushier plants with more stems. Flowers until the first frost if you keep cutting.", stems:"5–10 stems a plant a week"},
  {id:"fl-zinnia", name:"Zinnias", fam:"flowers", how:"module", sp:25, th:8, hw:10, tender:true,
   huw:H([4,5],[4],[4,6],[7,8,9]), tip:"Need warmth: sow in late April or May and plant out once nights are warm. Cut them when the stem below the flower is stiff.", stems:"3–5 stems a plant a week"},
  {id:"fl-sunflower", name:"Sunflowers", fam:"flowers", how:"module", sp:30, th:10, hw:4, tender:true, succ:3, sowings:3,
   huw:H([4,5,6],[4],[3,4],[7,8,9]), tip:"Grow branching or pollen-free varieties for cutting. Single-stem kinds give one flower each, so sow a few every three weeks.", stems:"1 stem a plant (single-stem) or 5–10 (branching)"},
  {id:"fl-cornflower", name:"Cornflowers", fam:"flowers", how:"module", sp:25, th:9, hw:8, succ:4, sowings:2,
   huw:H([3,4,5,9],[],[4,5],[6,7,8]), tip:"Hardy and easy. A September sowing overwinters and flowers from May; spring sowings follow on.", stems:"plenty of small stems"},
  {id:"fl-calendula", name:"Calendula (pot marigold)", fam:"flowers", how:"direct", sp:30, th:8, hw:12,
   huw:H([3,4,5,6],[],null,[6,7,8,9,10]), tip:"Sow straight in the ground. Hardy and quick, the petals are edible, and it draws in hoverflies that eat aphids.", stems:"plenty all summer"},
  {id:"fl-ammi", name:"Ammi (bishop’s flower)", fam:"flowers", how:"module", sp:30, th:10, hw:8,
   huw:H([3,4,9],[3],[5,6],[6,7,8]), tip:"White lacy flowers that go with everything. Hardy: a September sowing gives stronger plants. Stake them, as they grow tall.", stems:"lots of stems a plant"},
  {id:"fl-snapdragon", name:"Snapdragons (antirrhinum)", fam:"flowers", how:"module", sp:25, th:8, hw:12,
   huw:H([2,3,4],[2,3,4],[8,10],[6,7,8,9]), tip:"Tiny seed: sprinkle on the surface and don’t cover. Pinch out the tip for more stems.", stems:"3–6 stems a plant a week"},
  {id:"fl-dahlia", name:"Dahlias (tubers)", fam:"flowers", how:"pot", sp:60, th:8, hw:14, tender:true, start:"Pot up dahlia tubers",
   huw:H([3,4],[3,4],[6,8],[7,8,9,10]), tip:"Start tubers in pots under cover in spring and plant out after the last frost. Lift and store them in winter, or mulch deeply where winters are mild.", stems:"10–20 stems a plant over the season"},
  {id:"fl-nigella", name:"Nigella (love-in-a-mist)", fam:"flowers", how:"direct", sp:20, th:10, hw:6, succ:4, sowings:2,
   huw:H([3,4,5,9],[],null,[6,7,8]), tip:"Sow where it’s to flower: it hates being moved. The seed heads are good for drying too.", stems:"a few stems a plant"},
  {id:"fl-scabious", name:"Scabious", fam:"flowers", how:"module", sp:30, th:8, hw:12,
   huw:H([3,4],[3],[6,8],[7,8,9]), tip:"Bees love it. Cut often and it keeps flowering into autumn.", stems:"5–10 stems a plant a week"},
  {id:"fl-tulip", name:"Tulips (bulbs)", fam:"flowers", how:"sets", sp:10, th:22, hw:3, start:"Plant tulip bulbs",
   huw:H([11,12],[],null,[4,5]), tip:"Plant bulbs 15 cm deep in November or December. For cutting, treat them as one-offs and lift the bed for summer crops.", stems:"1 stem a bulb"}
];
FLOWER_CROPS.forEach(c => { c.flower = true; });
CROPS.push.apply(CROPS, FLOWER_CROPS);
/* ---------- fruit: planted once and kept for years (perennial), picked in season every year ----------
   pick = picking months; th = weeks from planting to the first picking; they stay in their bed (hw ten years). */
const FRUIT_CROPS = [
  {id:"strawberries", name:"Strawberries", fam:"fruit", how:"sets", sp:25, th:40, hw:520, start:"Plant strawberry plants", pick:[6,7],
   huw:H([8,9],[],null,[6,7]), tip:"Plant in late summer for a full crop next June. Tuck straw under the fruit, net against birds, and replace the plants every three or four years."},
  {id:"raspberries", name:"Raspberries", fam:"fruit", how:"sets", sp:30, th:30, hw:520, start:"Plant raspberry canes", pick:[7,8,9],
   huw:H([11,12,1],[],null,[7,8,9]), tip:"Plant bare-root canes in winter against posts and wires. Summer kinds fruit on last year’s canes, autumn kinds on this year’s."},
  {id:"blueberries", name:"Blueberries", fam:"fruit", how:"sets", sp:100, th:30, hw:520, start:"Plant blueberry bushes", pick:[7,8,9],
   huw:H([11,12,1,2],[],null,[7,8,9]), tip:"They need acid soil: most allotments are too limey, so grow them in big pots or a bed of ericaceous compost, watered with rainwater. Two kinds crop better than one."},
  {id:"gooseberries", name:"Gooseberries", fam:"fruit", how:"sets", sp:100, th:26, hw:520, start:"Plant gooseberry bushes", pick:[6,7],
   huw:H([11,12,1,2],[],null,[6,7]), tip:"Plant bare-root bushes in winter. Prune to an open goblet shape so you can reach the fruit and air gets in."},
  {id:"rhubarb", name:"Rhubarb", fam:"fruit", how:"sets", sp:60, th:68, hw:520, start:"Plant rhubarb crowns", pick:[4,5,6,7],
   huw:H([11,12,1,2,3],[],null,[4,5,6,7]), tip:"Plant crowns in winter and don’t pull any stalks the first year. Stop picking in July so the plant builds up for next year; mulch it each winter."}
];
FRUIT_CROPS.forEach(c => { c.perennial = true; });
CROPS.push.apply(CROPS, FRUIT_CROPS);
/* ---------- how easy, how much, how often ----------
   level: "easy" = staples and easy to grow, "try" = a bit more care, "skill" = needs warmth, space,
   a long season or pest protection. Based on Which? Gardening's easiest veg (lettuce, beans,
   courgettes, tomatoes, potatoes), the RHS's note that cabbages are slow and space-hungry, and
   Real Seeds' growing notes.
   eat: [portion g per meal for a two-person household, meals a week, weeks a year you'd eat it,
         yield kg per m²]. Where the owner's 2026 "How much food" sheet has a figure it is used here.
   keep: months it stores (0 = eat fresh). succ / sowings: weeks between repeat sowings and the
   most sowings worth planning, following Charles Dowding and the RHS on successional sowing. */
const GUIDE = {
  "strawberries":{level:"easy", eat:[150,2,5,1.5], keep:6}, "raspberries":{level:"easy", eat:[125,2,8,1], keep:9}, "blueberries":{level:"try", eat:[100,2,8,3], keep:9}, "gooseberries":{level:"easy", eat:[150,1,5,4], keep:9}, "rhubarb":{level:"easy", eat:[200,1,10,8], keep:9},
  "potato-early":{level:"easy", eat:[1000,1,6,9], keep:0}, "potato-second":{level:"easy", eat:[1000,1,8,9], keep:0}, "potato-main":{level:"easy", eat:[1000,1,30,9], keep:6},
  "onions-sets":{level:"easy", eat:[250,2,52,12], keep:9}, "onions-seed":{level:"try", eat:[250,2,52,12], keep:9}, "garlic":{level:"easy", eat:[30,2,52,2.5], keep:10}, "shallots":{level:"easy", eat:[100,1,30,6], keep:9},
  "bean-broad":{level:"easy", eat:[200,1,8,1.5], keep:0}, "bean-runner":{level:"easy", eat:[250,1,12,3], keep:0}, "bean-bush":{level:"easy", eat:[200,1,10,1.5], keep:0, succ:6, sowings:2}, "bean-climbing":{level:"easy", eat:[200,1,10,2], keep:0},
  "peas":{level:"easy", eat:[150,1,8,1], keep:0, succ:4, sowings:3},
  "courgettes":{level:"easy", eat:[300,1,16,6], keep:0, succ:8, sowings:2}, "squash-summer":{level:"easy", eat:[300,1,10,5], keep:0},
  "tomatoes":{level:"easy", eat:[300,2,12,15], keep:0},
  "lettuce":{level:"easy", eat:[100,1,30,7], keep:0, succ:3, sowings:5}, "radish":{level:"easy", eat:[100,1,12,1.5], keep:0, succ:2, sowings:6},
  "beetroot":{level:"easy", eat:[300,1,20,6.25], keep:4, succ:4, sowings:3}, "chard":{level:"easy", eat:[200,1,30,4], keep:0, succ:12, sowings:2},
  "kale":{level:"easy", eat:[200,1,30,6], keep:0}, "leeks":{level:"easy", eat:[200,1,20,9], keep:0},
  "rocket":{level:"easy", eat:[100,1,20,3], keep:0, succ:3, sowings:4}, "spring-onion":{level:"easy", eat:[100,1,16,8], keep:0, succ:4, sowings:3}, "mustards":{level:"easy", eat:[100,1,20,2], keep:0, succ:3, sowings:3},
  "carrots":{level:"try", eat:[300,1,25,10], keep:5, succ:5, sowings:3}, "parsnips":{level:"try", eat:[300,1,16,3], keep:0},
  "spinach":{level:"try", eat:[150,1,20,2], keep:0, succ:4, sowings:3}, "squash-winter":{level:"try", eat:[1000,1,30,6], keep:6},
  "cucumbers":{level:"try", eat:[400,1,12,12], keep:0}, "sweetcorn":{level:"try", eat:[300,1,6,1.2], keep:0, succ:4, sowings:2},
  "calabrese":{level:"try", eat:[400,1,8,1.8], keep:0, succ:6, sowings:2}, "kohlrabi":{level:"try", eat:[200,1,10,3], keep:2, succ:5, sowings:3},
  "turnips":{level:"try", eat:[200,1,10,3], keep:2, succ:5, sowings:3}, "swede":{level:"try", eat:[400,1,16,4], keep:3},
  "fennel":{level:"try", eat:[300,1,10,7.2], keep:0}, "pak-choi":{level:"try", eat:[150,1,10,3], keep:0, succ:3, sowings:3},
  "coriander":{level:"try", eat:[20,2,20,1], keep:0, succ:3, sowings:4}, "dill":{level:"try", eat:[20,1,12,1], keep:0, succ:4, sowings:3}, "parsley":{level:"try", eat:[20,2,30,2], keep:0},
  "chicory":{level:"try", eat:[150,1,12,2], keep:0}, "radish-winter":{level:"try", eat:[200,1,12,3], keep:2},
  "aubergine":{level:"skill", eat:[300,1,10,6], keep:0}, "peppers":{level:"skill", eat:[300,2,12,2.4], keep:0}, "basil":{level:"skill", eat:[20,2,12,1], keep:0, succ:4, sowings:2},
  "celery":{level:"skill", eat:[300,1,10,4], keep:0}, "celeriac":{level:"skill", eat:[400,1,12,4], keep:3},
  "cauliflower":{level:"skill", eat:[500,1,6,5], keep:0}, "cauliflower-winter":{level:"skill", eat:[500,1,6,3], keep:0},
  "cabbage-spring":{level:"skill", eat:[400,1,8,4], keep:0}, "cabbage-summer":{level:"skill", eat:[400,1,10,4], keep:0}, "cabbage-winter":{level:"skill", eat:[400,1,14,4], keep:0},
  "sprouts":{level:"skill", eat:[250,1,12,1.5], keep:0}, "psb-summer":{level:"skill", eat:[250,1,8,1], keep:0}, "psb-early":{level:"skill", eat:[250,1,8,1], keep:0},
  "napa":{level:"skill", eat:[400,1,6,3], keep:0},
  "fl-sweetpea":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-cosmos":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-zinnia":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-sunflower":{level:"flowers", eat:[0,0,0,2], keep:0, succ:3, sowings:3}, "fl-cornflower":{level:"flowers", eat:[0,0,0,2], keep:0, succ:4, sowings:2}, "fl-calendula":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-ammi":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-snapdragon":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-dahlia":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-nigella":{level:"flowers", eat:[0,0,0,2], keep:0, succ:4, sowings:2}, "fl-scabious":{level:"flowers", eat:[0,0,0,2], keep:0}, "fl-tulip":{level:"flowers", eat:[0,0,0,2], keep:0},
  "gm-mustard":{level:"gm", eat:[0,0,0,1], keep:0}, "gm-phacelia":{level:"gm", eat:[0,0,0,1], keep:0}, "gm-buckwheat":{level:"gm", eat:[0,0,0,1], keep:0}, "gm-clover":{level:"gm", eat:[0,0,0,1], keep:0}, "gm-tares":{level:"gm", eat:[0,0,0,1], keep:0}, "gm-fieldbeans":{level:"gm", eat:[0,0,0,1], keep:0}, "gm-rye":{level:"gm", eat:[0,0,0,1], keep:0}, "oca":{level:"skill", eat:[300,1,8,2], keep:3}, "salsify":{level:"skill", eat:[200,1,10,2], keep:0}
};
/* Dowding's second crops: what follows well when a crop is cleared */
const FOLLOWS = {"potato-early":["leeks","lettuce","beetroot"], "potato-second":["leeks","lettuce","beetroot"], "onions-sets":["chicory","spinach"], "onions-seed":["chicory","spinach"], "beetroot":["celery","spinach"], "carrots":["kale","cabbage-spring","calabrese"], "courgettes":["spring-onion","cabbage-spring"], "bean-climbing":["garlic"], "bean-runner":["garlic"], "squash-winter":["garlic"], "garlic":["leeks","carrots","beetroot"], "bean-broad":["leeks","kale"], "peas":["leeks","kale","fennel"], "lettuce":["fennel","bean-bush","beetroot"], "radish":["bean-bush","courgettes"]};
/* Dowding: these are best sown at particular times rather than all season */
const TIMING = {"lettuce":"Dowding finds spring and early-summer sowings do best; late-summer sowings are prone to mildew.", "spinach":"Spring sowings bolt in summer. A late-August sowing gives leaves through autumn and winter (Dowding).", "fennel":"A late-July sowing makes better bulbs than spring sowings, which tend to bolt (Dowding).", "peas":"Spring sowings crop best; summer sowings tend to mildew (Dowding).", "bean-broad":"Best sown in spring, or in late autumn to overwinter.", "spring-onion":"Spring sowings do best (Dowding).", "chicory":"Sow in late summer for autumn and winter leaves.", "rocket":"Late-summer sowings last longest; spring ones flower fast."};
CROPS.forEach(c => { const g = GUIDE[c.id] || {level:"try", eat:[200,1,10,2], keep:0}; c.level = g.level; c.eat = g.eat; c.keep = g.keep; if(g.succ){ c.succ = g.succ; c.sowings = g.sowings; } else if(c.succ){ c.sowings = 3; } c.follows = FOLLOWS[c.id] || []; c.timing = TIMING[c.id] || ""; });
/* well-known potatoes, so a list that says "Charlotte" or "King Edward" lands on the right kind */
const POTATOES = [
  ["potato-early", ["Red Duke of York", "Duke of York", "Arran Pilot", "Pentland Javelin", "Maris Bard", "Lady Christl", "Sharpe’s Express", "Jersey Royal", "Casablanca", "Epicure", "Home Guard", "Foremost"]],
  ["potato-second", ["Charlotte", "Kestrel", "Maris Peer", "Estima", "Wilja", "British Queen", "Jazzy", "Ratte", "Nadine"]],
  ["potato-main", ["King Edward", "Maris Piper", "Desiree", "Pink Fir Apple", "Sarpo Mira", "Sarpo Axona", "Kerr’s Pink", "Golden Wonder", "Pentland Crown", "Pentland Dell", "Setanta", "Markies"]]
];
/* still worth planting after the usual months, when someone starts their plan late (half-months, as in the Real Seeds calendar) */
const LATE_SOW = {"potato-early":"4a-5a", "potato-second":"4a-5a", "onions-sets":"4a-4b", "shallots":"4a-4b"};
const LEVELS = [["easy", "Staples & easy to grow", "Start here. Reliable crops that forgive a few mistakes."], ["try", "Worth a try", "A bit more care: steady watering, thinning, or a pest to watch for."], ["skill", "For when you’re confident", "Need warmth, a long season, lots of space or netting against pests."]];
const FAMILIES = {potatoes:"Potatoes", legumes:"Peas & beans", brassicas:"Cabbage family", roots:"Roots", alliums:"Onion family", solanaceae:"Tomato family", cucurbits:"Squash family", salads:"Salads & leaves", herbs:"Herbs", flowers:"Cut flowers", fruit:"Fruit", other:"Other"};
const POPULAR = ["lettuce","radish","beetroot","carrots","bean-bush","bean-runner","peas","courgettes","tomatoes","potato-early","onions-sets","garlic","kale","spinach","leeks","chard"];
/* How each crop is eaten. [harvest style, what one portion looks like (for two people), weeks of fresh eating, ways to make it last [label, extra months]]
   Harvest style: "pick" = picked little and often over weeks; "bulk" = harvested in one go and stored; "ground" = stays in the ground and is lifted as needed, often into winter.
   Portions and storage follow the 2026 "How much food" sheet where it covers the crop. */
const FOOD = {
  "strawberries":["pick", "a bowlful, about 15 berries", 5, [["Freeze or make jam", 6]]],
  "raspberries":["pick", "a punnet", 8, [["Freeze", 9]]],
  "blueberries":["pick", "a handful", 8, [["Freeze", 9]]],
  "gooseberries":["pick", "a bowlful", 5, [["Freeze or make jam", 9]]],
  "rhubarb":["pick", "2–3 stalks", 10, [["Chop and freeze", 9]]],
  "aubergine":["pick", "1 large fruit", 10, [["Roast and freeze", 12]]],
  "basil":["pick", "a handful of leaves", 12, [["Make pesto and freeze", 6]]],
  "bean-bush":["pick", "a big handful, about 30 pods", 8, [["Blanch and freeze", 8]]],
  "bean-broad":["pick", "a small bowl shelled (about 600 g in the pod)", 6, [["Blanch and freeze", 8]]],
  "bean-climbing":["pick", "a big handful, about 25 pods", 9, [["Blanch and freeze", 8]]],
  "bean-runner":["pick", "8–10 pods, sliced", 10, [["Blanch and freeze", 8]]],
  "beetroot":["ground", "3 medium roots", 16, [["Leave some in the ground into winter", 2], ["Pickle in jars", 10]]],
  "calabrese":["pick", "1 main head, or a bowl of side shoots", 8, [["Blanch and freeze", 10]]],
  "psb-summer":["pick", "a bunch of 8–10 spears", 8, [["Blanch and freeze", 6]]],
  "psb-early":["pick", "a bunch of 8–10 spears", 8, [["Blanch and freeze", 6]]],
  "sprouts":["ground", "about 20 sprouts", 12, [["Blanch and freeze", 4]]],
  "cabbage-spring":["pick", "half a cabbage", 8, []],
  "cabbage-summer":["pick", "half a cabbage", 8, [["Make sauerkraut", 6]]],
  "cabbage-winter":["ground", "half a cabbage", 14, [["Make sauerkraut", 6]]],
  "cauliflower":["bulk", "half a head", 4, [["Blanch and freeze the florets", 12]]],
  "cauliflower-winter":["bulk", "half a head", 4, [["Blanch and freeze the florets", 8]]],
  "carrots":["ground", "4–5 medium carrots", 16, [["Leave in the ground into winter", 3], ["Blanch and freeze", 8]]],
  "celery":["pick", "3–4 sticks", 10, [["Chop and freeze for cooking", 6]]],
  "celeriac":["ground", "a quarter of a root", 12, [["Lift and store in a box of sand", 3]]],
  "chicory":["pick", "1 head", 12, []],
  "coriander":["pick", "a small bunch", 20, [["Chop and freeze in oil", 4]]],
  "courgettes":["pick", "1–2 medium courgettes", 14, [["Blanch and freeze, or make chutney", 6]]],
  "cucumbers":["pick", "1 cucumber", 12, [["Pickle in jars", 6]]],
  "dill":["pick", "a few sprigs", 12, [["Freeze or dry", 4]]],
  "fennel":["pick", "1 bulb", 10, [["Blanch and freeze", 12]]],
  "garlic":["bulk", "about 6 cloves", 4, [["Cure and hang somewhere dry", 9]]],
  "kale":["ground", "two big handfuls of leaves", 30, [["Blanch and freeze", 4]]],
  "kohlrabi":["pick", "1 bulb", 10, [["Store somewhere cool", 2]]],
  "leeks":["ground", "2 medium leeks", 20, [["Chop and freeze", 4]]],
  "lettuce":["pick", "a small head, or two big handfuls of leaves", 30, []],
  "mustards":["pick", "two handfuls of leaves", 20, []],
  "oca":["bulk", "a bowl of tubers", 6, [["Store like potatoes", 3]]],
  "onions-seed":["bulk", "2 medium onions", 4, [["Cure and hang somewhere dry", 9]]],
  "onions-sets":["bulk", "2 medium onions", 4, [["Cure and hang somewhere dry", 9]]],
  "napa":["pick", "a quarter of a head", 6, [["Make kimchi", 4]]],
  "pak-choi":["pick", "1 head", 10, []],
  "parsley":["pick", "a small bunch", 30, [["Chop and freeze", 4]]],
  "parsnips":["ground", "2 medium roots", 16, [["Leave in the ground all winter", 2]]],
  "peas":["pick", "a small bowl shelled (about 400 g in the pod)", 6, [["Blanch and freeze", 10]]],
  "peppers":["pick", "1 large pepper", 12, [["Chop and freeze", 12]]],
  "potato-early":["ground", "about 1 kg, a meal’s worth", 6, []],
  "potato-second":["ground", "about 1 kg, a meal’s worth", 8, [["Store in hessian sacks in the dark", 2]]],
  "potato-main":["bulk", "about 1 kg, a meal’s worth", 6, [["Store in hessian sacks in the dark", 8]]],
  "radish":["pick", "a bunch of 8–10", 10, []],
  "radish-winter":["ground", "1 medium root", 12, [["Store in a box of sand", 2]]],
  "rocket":["pick", "two handfuls", 20, [["Make pesto", 3]]],
  "salsify":["ground", "3–4 roots", 12, []],
  "shallots":["bulk", "4–5 shallots", 4, [["Cure and hang somewhere dry", 8]]],
  "spinach":["pick", "two big handfuls (it wilts right down)", 20, [["Blanch and freeze", 6]]],
  "spring-onion":["pick", "a bunch of 6–8", 16, [["Chop and freeze", 6]]],
  "squash-summer":["pick", "1 squash", 10, []],
  "squash-winter":["bulk", "about a quarter of a squash", 6, [["Cure, then store somewhere cool and dark", 6]]],
  "swede":["ground", "half a swede", 16, [["Leave in the ground over winter", 2]]],
  "sweetcorn":["bulk", "2 cobs", 4, [["Blanch and freeze the kernels", 8]]],
  "chard":["pick", "a big bunch of leaves", 30, [["Blanch and freeze", 3]]],
  "tomatoes":["pick", "3–4 tomatoes, or a bowl of cherry tomatoes", 12, [["Make sauce and freeze", 12]]],
  "turnips":["pick", "3 small turnips", 10, [["Store somewhere cool", 2]]]
};
/* sun: "full" crops sulk in shade; "shade" crops cope with part shade and like it in midsummer */
const SUN_FULL = ["fl-sweetpea","fl-cosmos","fl-zinnia","fl-sunflower","fl-dahlia","fl-snapdragon","fl-scabious","fl-calendula","aubergine","basil","bean-bush","bean-climbing","bean-runner","courgettes","cucumbers","peppers","squash-summer","squash-winter","sweetcorn","tomatoes","onions-seed","onions-sets","garlic","shallots","oca"];
const SUN_SHADE = ["lettuce","spinach","chard","rocket","mustards","pak-choi","parsley","coriander","kale","chicory","radish","beetroot","peas"];
/* Leafy crops you can grow as cut-and-come-again leaves: sown thickly (about 100 plants a m², as on
   the owner's 2026 sheet), cut 3–5 cm above the base every 2–3 weeks so they regrow. true = the usual way to grow it. */
const CUT_LEAF = {"lettuce":false, "rocket":true, "mustards":true, "spinach":false, "chard":false, "pak-choi":false};
/* Standard portion for one adult, in grams. 80 g is the NHS "one of your 5 a day" portion of veg
   (3 heaped tablespoons, or a cereal bowl of salad). Potatoes don't count towards 5 a day; a main-meal
   portion is about 200 g. Garlic, herbs and spring onions are flavourings, so their portions are small. */
const STD = {"potato-early":200, "potato-second":200, "potato-main":200, "garlic":5, "basil":5, "coriander":5, "dill":3, "parsley":5,
  "spring-onion":30, "shallots":40, "rocket":40, "mustards":40, "radish":40, "onions-sets":75, "onions-seed":75, "squash-winter":120};
CROPS.forEach(c => { c.std = STD[c.id] || 80; });
CROPS.forEach(c => { const f = FOOD[c.id] || ["pick", "", c.eat[2], []]; c.style = f[0]; c.portion = f[1]; c.fresh = f[2]; c.uses = f[3]; c.sun = SUN_FULL.includes(c.id) ? "full" : SUN_SHADE.includes(c.id) ? "shade" : "any"; });
/* ---------- what people want from their plot (the opening questions) ----------
   Used to suggest a starter set of crops. "Stores well", "big harvests" and "easy" come from the data
   above; these lists cover the rest. VALUE: dear to buy in the shops, or poor when bought (salads, herbs,
   beans, soft-skinned veg). KIDS: quick, big or fun. WILDLIFE: flowers bees and hoverflies use. */
const AIMS = [
  ["most", "Get the most food from my space", "Keep every bed busy through the seasons"],
  ["balance", "A steady, balanced supply all year", "Something to pick every month, not one glut"],
  ["store", "Food to store for winter", "Potatoes, onions, squash, roots and the freezer"],
  ["save", "Save money", "Grow what’s dear to buy"],
  ["easy", "Keep it easy", "Little time, few failures"],
  ["flowers", "Flowers for cutting", "Bunches for the house"],
  ["kids", "Fun to grow with children", "Quick, big and easy to pick"],
  ["wildlife", "Help bees and wildlife", "Flowers among the veg"]
];
const VALUE = ["tomatoes","bean-climbing","bean-runner","bean-bush","courgettes","lettuce","rocket","mustards","spinach","chard","kale","peas","garlic","basil","coriander","parsley","dill","cucumbers","psb-early","psb-summer","fennel","pak-choi","spring-onion","calabrese","peppers","aubergine","celeriac","shallots"];
const KIDS = ["radish","peas","fl-sunflower","potato-early","squash-winter","bean-runner","carrots","courgettes","tomatoes","fl-calendula","bean-broad"];
const WILDLIFE = ["fl-calendula","fl-cornflower","fl-cosmos","fl-scabious","fl-sunflower","fl-ammi","fl-zinnia","bean-broad","bean-runner","fl-nigella"];
/* the crop chooser's groups, by what things are (difficulty is shown on each crop instead) */
const TYPES = [["salads", "Salads & leaves"], ["roots", "Roots"], ["legumes", "Peas & beans"], ["brassicas", "Cabbage family"], ["alliums", "Onions, leeks & garlic"], ["potatoes", "Potatoes"], ["cucurbits", "Courgettes, squash & cucumbers"], ["solanaceae", "Tomatoes, peppers & aubergines"], ["herbs", "Herbs"], ["other", "Other crops"], ["fruit", "Fruit"], ["flowers", "Cut flowers"]];
/* what to grow in each year of a new plot */
const STAGES_PLOT = [
  [1, "Year 1: just taken it on", "Clear a few beds well rather than all of them badly. Grow easy staples in what you’ve cleared, and cover the rest with cardboard or sheeting so it’s ready next year."],
  [2, "Year 2: getting going", "Most beds are workable. Keep the staples, add a few ‘worth a try’ crops, and start sowing little and often."],
  [3, "Year 3 and beyond", "The whole plot is in use. Rotate crop families round the beds, overwinter crops, and try the trickier ones."]
];

if(typeof module !== "undefined") module.exports = {CROPS, FAMILIES, POPULAR, LEVELS, FOOD, STAGES_PLOT};

/* ---------- spacing, plants per m² and yield per m² ----------
   From the owner's "Plant Spacings and Yield per sq m" sheet (Dec 2026): [spacing between plants in cm,
   plants per m², kg per m²]. Ranges use the middle (cabbage 30–50 cm → 40, squash 100–200 cm → 150,
   potatoes 5–7 a m² → 6). Crops the sheet doesn't cover keep their earlier figures. */
const SPACING = {
  "potato-early":[40,6,9], "potato-second":[40,6,9], "potato-main":[40,6,9], "carrots":[5,100,10], "swede":[20,15,10],
  "beetroot":[10,50,6], "radish":[10,150,4], "turnips":[7.5,50,7.5], "celery":[30,8,5], "celeriac":[35,9,6], "fennel":[25,16,7],
  "tomatoes":[60,3,15], "peppers":[40,6,2.5], "aubergine":[45,4,6], "cucumbers":[50,4,12], "courgettes":[100,1,6], "squash-summer":[100,1,6],
  "squash-winter":[150,0.75,6], "sweetcorn":[35,9,3], "leeks":[20,25,9], "onions-seed":[15,35,12], "onions-sets":[15,35,12], "garlic":[15,30,2.5],
  "spring-onion":[10,500,8], "cabbage-spring":[40,5,7], "cabbage-summer":[40,5,7], "cabbage-winter":[40,5,7], "napa":[35,8,8],
  "cauliflower":[50,4,5], "cauliflower-winter":[50,4,5], "calabrese":[35,4,2], "sprouts":[40,5,5], "kale":[35,5,6], "pak-choi":[25,15,4],
  "kohlrabi":[20,20,4.5], "peas":[10,350,6], "bean-climbing":[25,10,6], "bean-runner":[25,10,6], "bean-bush":[20,25,5], "bean-broad":[20,25,5],
  "chard":[25,16,8], "lettuce":[10,100,7], "spinach":[10,100,4], "chicory":[25,16,5], "rocket":[10,100,3], "mustards":[15,100,3],
  "strawberries":[25,16,1.5], "raspberries":[30,7,1], "blueberries":[100,1,3], "gooseberries":[100,1,4], "rhubarb":[60,2,8]
};
/* clumps: several plants sown together at each spot (multisown), so plants per m² is more than the spacing suggests */
const CLUMPS = {"beetroot":"or clumps of 3–4 every 25 cm", "spring-onion":"in clumps", "peas":"in clumps"};
/* storage in a word or three, for each way of making a crop last */
const SHORT_USE = {"Roast and freeze":"Roast and freeze", "Make pesto and freeze":"Pesto, freeze", "Blanch and freeze":"Blanch and freeze", "Leave some in the ground into winter":"Leave in ground",
  "Pickle in jars":"Pickle", "Make sauerkraut":"Sauerkraut", "Blanch and freeze the florets":"Blanch and freeze", "Leave in the ground into winter":"Leave in ground",
  "Chop and freeze for cooking":"Chop and freeze", "Lift and store in a box of sand":"Box of sand", "Chop and freeze in oil":"Freeze in oil", "Blanch and freeze, or make chutney":"Freeze or chutney",
  "Freeze or dry":"Freeze or dry", "Cure and hang somewhere dry":"Hang in garage", "Store somewhere cool":"Cool shed", "Chop and freeze":"Chop and freeze", "Store like potatoes":"Sack in garage",
  "Make kimchi":"Kimchi", "Leave in the ground all winter":"Leave in ground", "Store in hessian sacks in the dark":"Sack in garage", "Store in a box of sand":"Box of sand", "Make pesto":"Pesto",
  "Cure, then store somewhere cool and dark":"Cool, dark shelf", "Leave in the ground over winter":"Leave in ground", "Blanch and freeze the kernels":"Blanch and freeze", "Make sauce and freeze":"Sauce, freeze",
  "Freeze or make jam":"Freeze or jam", "Freeze":"Freeze"};
CROPS.forEach(c => {
  const sp = SPACING[c.id];
  if(sp){ c.sp = sp[0]; c.ppm = sp[1]; c.eat[3] = sp[2]; c.fromSheet = true; }
  else c.ppm = Math.round(1e4 / (c.sp * (c.sp >= 25 ? c.sp : 30)) * 10) / 10;
  /* the gap between rows: square spacing for big plants; closer crops sit closer in the row, so rows are wider apart */
  c.row = Math.min(150, Math.max(c.sp, Math.round(1e4 / (c.ppm * c.sp) / 5) * 5));
  c.clump = CLUMPS[c.id] || "";
  (c.uses || []).forEach(u => { u[2] = SHORT_USE[u[0]] || u[0]; });
});

/* ---------- good pairs: grown together, or one straight after the other (offered at the end of the first visit) ----------
   [id, name, "together" | "after", crops, what happens and when] */
const COMBOS = [
  ["spuds-leeks", "Early potatoes, then leeks", "after", ["potato-early", "leeks"], "Plant potatoes in March and lift them in June or July; leeks sown in April go straight into the same ground and stand all winter."],
  ["broad-kale", "Broad beans, then kale", "after", ["bean-broad", "kale"], "Broad beans sown in February or March are finished by early July; kale planted after them crops from autumn into spring."],
  ["peas-beet", "Early peas, then beetroot", "after", ["peas", "beetroot"], "Peas sown in March finish in July; a July sowing of beetroot gives roots for autumn and winter."],
  ["garlic-salad", "Garlic, then autumn leaves", "after", ["garlic", "mustards"], "Garlic planted in autumn comes out in July; sow mustards and mizuna in its place for leaves until winter."],
  ["sisters", "Three sisters", "together", ["sweetcorn", "bean-climbing", "squash-winter"], "All go out in late May: beans climb the corn, squash covers the ground. Beans from July, corn in August, squash in October to store."],
  ["onion-carrot", "Onions with carrots", "together", ["onions-sets", "carrots"], "In alternate rows: the onion smell is said to put off carrot fly. Onions come out in August; carrots run on into winter."],
  ["tom-basil", "Tomatoes with basil", "together", ["tomatoes", "basil"], "Both love warmth: basil tucks in at the foot of the tomatoes, and you pick both from July."],
  ["salad", "A salad bed all summer", "together", ["lettuce", "radish", "rocket"], "Sow a little every few weeks from March to August for salad from May to October."]
];
