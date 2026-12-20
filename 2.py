class Student:
    def show(self):
        print("student class")

class Rudra(Student):
    def display(self):
        print("Rudra class")

obj = Rudra()
obj.show()
obj.display()


try:
    a = int(input("Enter a number:"))
    b = int(input("Enter a number:"))
    c = a/b
    print(c)

except ZeroDivisionError:
    print("Cannot divide by zero")

except ValueError:
    print("Invalid input")

finally:
        print("Program Excuted")