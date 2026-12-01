# Presents

Presents is a game where the player acts as an elf on the packaging line at Santa's workshop at the North Pole. There are a lot of presents going out this year, and the player needs to keep the presents from getting log-jammed. His job is to take toys from a conveyor belt at the left, pick them up, rotate them if needed, and put them into boxes on a conveyor belt on the right. Once a box is completely filled, it's flaps close, it becomes a present, and it is eligible to move on down the packaging process.

The toy conveyor moves toys in from offscreen, from left to right. These toys are randomly generated polyominoes, with a cell count less than or equal to 5. Toys move right on the toy conveyor until they reach a barrier and cannot continue.

The box conveyor moves boxes in from offscreen, from top to bottom. These boxes are randomly generated rectangles, with width and height both greater than 1 and less than 6. The boxes move downward toward the present conveyer. Once a box is completely filled with toys it becomes a present, and it can pass through a semi-permeable barrier onto the present conveyor and then offscreen to the bottom.

The player selects a tos to move by clicking on one of its cells with the left mouse button. While the player continues to hold the left mouse button, an outline of the toy and its translucent interior become visible as an indictor at the mouse's position. If the player can place the toy, the indicator is green, otherwise red. Clicking the right mouse button while holding the toy causes it to rotate 90 degrees clockwise. Releasing the left mouse button while the indicator is red simply releases the selection. Releasing it while green moves the selection to a new spot.

There is a region called the table that the player can use as a staging area. Toys placed there can be selected moved.

If the entire toy conveyer becomes filled, such that a newly created toy cannot move onto the screen, the player loses. As presents pass off the screen, the player receives 100 * w * h points.

On conveyor belts, toys and placement indicator snap to the moving grid of the conveyor, which is constantly moving. No toy, box, or present is ever out of alignment with the moving grid.

I have written a skeleton for code structure in main.ts. I would like you to build out a prototype of this game using 2d drawing functions. Toy polyominoes should be visibly connected, with each cell small enough to fit inside the outline of a box. Boxes should have brown sides and darker brown bottoms. Conveyers should have gray moving slats running the width of the conveyor, with 3 slats per conveyor grid cell. Toys should be of various bright colors. Presents should be red, green, or blue, with white lines representing ribbons across the width and height of the present.

