import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Scanner;

abstract class User {
    private final String name;
    private final String studentId;

    protected User(String name, String studentId) {
        this.name = name;
        this.studentId = studentId;
    }

    public String getName() {
        return name;
    }

    public String getStudentId() {
        return studentId;
    }

    public abstract String getRole();
}

class Student extends User {
    public Student(String name, String studentId) {
        super(name, studentId);
    }

    @Override
    public String getRole() {
        return "Student";
    }
}

class MenuItem {
    private final int id;
    private final String name;
    private final String category;
    private final double price;

    public MenuItem(int id, String name, String category, double price) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.price = price;
    }

    public int getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getCategory() {
        return category;
    }

    public double getPrice() {
        return price;
    }
}

class CartItem {
    private final MenuItem menuItem;
    private int quantity;

    public CartItem(MenuItem menuItem, int quantity) {
        this.menuItem = menuItem;
        this.quantity = quantity;
    }

    public MenuItem getMenuItem() {
        return menuItem;
    }

    public int getQuantity() {
        return quantity;
    }

    public void addQuantity(int amount) {
        quantity += amount;
    }

    public double getLineTotal() {
        return menuItem.getPrice() * quantity;
    }
}

interface DiscountPolicy {
    double getDiscount(double subtotal, String couponCode);
}

class CampusDiscountPolicy implements DiscountPolicy {
    private static final String COUPON_CODE = "CAMPUS10";
    private static final double DISCOUNT_RATE = 0.10;

    @Override
    public double getDiscount(double subtotal, String couponCode) {
        if (COUPON_CODE.equalsIgnoreCase(couponCode.trim())) {
            return subtotal * DISCOUNT_RATE;
        }
        return 0.0;
    }
}

class ShoppingCart {
    private final List<CartItem> items = new ArrayList<CartItem>();

    public void addItem(MenuItem menuItem, int quantity) {
        for (CartItem item : items) {
            if (item.getMenuItem().getId() == menuItem.getId()) {
                item.addQuantity(quantity);
                return;
            }
        }
        items.add(new CartItem(menuItem, quantity));
    }

    public boolean isEmpty() {
        return items.isEmpty();
    }

    public List<CartItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    public double getSubtotal() {
        double subtotal = 0.0;
        for (CartItem item : items) {
            subtotal += item.getLineTotal();
        }
        return subtotal;
    }

    public void clear() {
        items.clear();
    }
}

class Order {
    private static int nextOrderNumber = 1001;

    private final int orderNumber;
    private final Student student;
    private final List<CartItem> items;
    private final double subtotal;
    private final double discount;
    private final double total;
    private final String pickupTime;

    public Order(Student student, ShoppingCart cart, double discount, String pickupTime) {
        this.orderNumber = nextOrderNumber++;
        this.student = student;
        this.items = new ArrayList<CartItem>();
        for (CartItem item : cart.getItems()) {
            this.items.add(new CartItem(item.getMenuItem(), item.getQuantity()));
        }
        this.subtotal = cart.getSubtotal();
        this.discount = discount;
        this.total = subtotal - discount;
        this.pickupTime = pickupTime;
    }

    public void printReceipt() {
        System.out.println("\n========== ORDER RECEIPT ==========");
        System.out.println("Order:       #" + orderNumber);
        System.out.println("Student:     " + student.getName() + " (" + student.getStudentId() + ")");
        for (CartItem item : items) {
            System.out.printf("%-22s x%-3d Rs. %.2f%n",
                    item.getMenuItem().getName(), item.getQuantity(), item.getLineTotal());
        }
        System.out.printf("Subtotal:                  Rs. %.2f%n", subtotal);
        System.out.printf("Discount:                 -Rs. %.2f%n", discount);
        System.out.printf("Total:                     Rs. %.2f%n", total);
        System.out.println("Pickup time: " + pickupTime);
        System.out.println("===================================");
    }
}

class CanteenSystem {
    private final List<MenuItem> menu = new ArrayList<MenuItem>();
    private final ShoppingCart cart = new ShoppingCart();
    private final DiscountPolicy discountPolicy = new CampusDiscountPolicy();
    private final Scanner scanner;

    public CanteenSystem(Scanner scanner) {
        this.scanner = scanner;
        loadMenu();
    }

    private void loadMenu() {
        menu.add(new MenuItem(1, "Masala Dosa", "Breakfast", 65.00));
        menu.add(new MenuItem(2, "Paneer Kathi Roll", "Snacks", 85.00));
        menu.add(new MenuItem(3, "Veg Buddha Bowl", "Meals", 110.00));
        menu.add(new MenuItem(4, "Cold Coffee", "Drinks", 55.00));
        menu.add(new MenuItem(5, "Classic Veg Burger", "Snacks", 75.00));
        menu.add(new MenuItem(6, "Rajma Rice Bowl", "Meals", 90.00));
        menu.add(new MenuItem(7, "Chicken Club Sandwich", "Snacks", 120.00));
        menu.add(new MenuItem(8, "Mango Lassi", "Drinks", 45.00));
    }

    public void run() {
        System.out.println("=== SMART COLLEGE CANTEEN ===");
        String name = readNonEmpty("Enter your name: ");
        String studentId = readNonEmpty("Enter your student ID: ");
        Student student = new Student(name, studentId);
        System.out.println("Welcome, " + student.getName() + " (" + student.getRole() + ")!");

        boolean running = true;
        while (running) {
            System.out.println("\n1. View menu");
            System.out.println("2. Add item to cart");
            System.out.println("3. View cart");
            System.out.println("4. Checkout");
            System.out.println("5. Exit");
            int choice = readInt("Choose an option: ");

            switch (choice) {
                case 1:
                    showMenu();
                    break;
                case 2:
                    addToCart();
                    break;
                case 3:
                    showCart();
                    break;
                case 4:
                    checkout(student);
                    break;
                case 5:
                    running = false;
                    System.out.println("Thank you for visiting the canteen!");
                    break;
                default:
                    System.out.println("Please choose an option from 1 to 5.");
            }
        }
    }

    private void showMenu() {
        System.out.println("\n--------------- MENU ---------------");
        System.out.printf("%-4s %-24s %-12s %s%n", "ID", "Item", "Category", "Price");
        for (MenuItem item : menu) {
            System.out.printf("%-4d %-24s %-12s Rs. %.2f%n",
                    item.getId(), item.getName(), item.getCategory(), item.getPrice());
        }
    }

    private void addToCart() {
        showMenu();
        int itemId = readInt("Enter the item ID (0 to cancel): ");
        if (itemId == 0) {
            return;
        }

        MenuItem selectedItem = findMenuItem(itemId);
        if (selectedItem == null) {
            System.out.println("That item ID is not on the menu.");
            return;
        }

        int quantity = readInt("Enter quantity: ");
        if (quantity <= 0) {
            System.out.println("Quantity must be greater than zero.");
            return;
        }

        cart.addItem(selectedItem, quantity);
        System.out.println(quantity + " x " + selectedItem.getName() + " added to your cart.");
    }

    private MenuItem findMenuItem(int itemId) {
        for (MenuItem item : menu) {
            if (item.getId() == itemId) {
                return item;
            }
        }
        return null;
    }

    private void showCart() {
        if (cart.isEmpty()) {
            System.out.println("Your cart is empty.");
            return;
        }
        System.out.println("\n--------------- CART ---------------");
        for (CartItem item : cart.getItems()) {
            System.out.printf("%-24s x%-3d Rs. %.2f%n",
                    item.getMenuItem().getName(), item.getQuantity(), item.getLineTotal());
        }
        System.out.printf("Subtotal: Rs. %.2f%n", cart.getSubtotal());
    }

    private void checkout(Student student) {
        if (cart.isEmpty()) {
            System.out.println("Your cart is empty. Add an item before checkout.");
            return;
        }

        showCart();
        System.out.print("Enter coupon code (press Enter to skip): ");
        String couponCode = scanner.nextLine().trim();
        double discount = discountPolicy.getDiscount(cart.getSubtotal(), couponCode);
        if (!couponCode.isEmpty() && discount == 0.0) {
            System.out.println("Invalid coupon. No discount was applied.");
        } else if (discount > 0.0) {
            System.out.println("CAMPUS10 applied: 10% off.");
        }

        String pickupTime = readNonEmpty("Enter pickup time (for example, 12:30 PM): ");
        Order order = new Order(student, cart, discount, pickupTime);
        order.printReceipt();
        cart.clear();
    }

    private int readInt(String prompt) {
        while (true) {
            System.out.print(prompt);
            String input = scanner.nextLine().trim();
            try {
                return Integer.parseInt(input);
            } catch (NumberFormatException exception) {
                System.out.println("Please enter a whole number.");
            }
        }
    }

    private String readNonEmpty(String prompt) {
        while (true) {
            System.out.print(prompt);
            String input = scanner.nextLine().trim();
            if (!input.isEmpty()) {
                return input;
            }
            System.out.println("This field cannot be empty.");
        }
    }
}

public class SmartCanteen {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        new CanteenSystem(scanner).run();
        scanner.close();
    }
}
